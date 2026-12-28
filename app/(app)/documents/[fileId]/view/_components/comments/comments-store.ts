import type { PdfViewer } from '@syncfusion/ej2-pdfviewer'
import type { CapturedAnnotation, FileComment } from '@/lib/comments'
import { getEcho } from '@/lib/echo'
import { onFileCommentChanged } from '@/lib/file-comments'
import { onFileShareChanged } from '@/lib/file-shares'
import { addComment, changeComment, listComments, removeComment } from '../../actions'
import { captureAnnotation, toViewerImport } from './pdf-annotations'

/** An annotation just made in the viewer, saved once the user writes its comment. */
export type AnnotationDraft = {
    viewerId: string
    /** The comment it is for a reply to: the one whose reply form was open; null for a new comment. */
    parentId: string | null
    /** The marked text. */
    subject: string
    saving: boolean
    error: string
}

/** The replies to one comment, loaded when the user first shows them. */
export type ReplyList = {
    items: FileComment[]
    shown: boolean
    loading: boolean
    error: string
}

export type CommentsState = {
    /** Last written or edited first. */
    comments: FileComment[]
    drafts: AnnotationDraft[]
    /** Until the comments are first loaded. */
    loading: boolean
    error: string
    /** The comment or reply clicked last, in the panel or through its annotation; for a draft, the annotation's viewer ID. */
    selectedId: string | null
    /** The comment or reply the user is asked to confirm deleting. */
    deletingId: string | null
    /** By comment ID; a comment's replies are missing until first shown. */
    replyLists: Record<string, ReplyList>
    /** How many times a link led to a comment: the panel scrolls to it again even if it is still selected. */
    shows: number
}

/** An annotation in the document, and the comment or reply it is of. */
type Mark = CapturedAnnotation & { commentId: string, parentId: string | null }

type ViewerEvent = { annotationId: string }
/** In pixels at 100% zoom, from the top left of the page; pages start at 1. */
type PageClickEvent = { x: number, y: number, pageNumber: number }

/** How long to wait before trying again to draw changes the user was in the way of. */
const DRAW_RETRY_MS = 300

const NO_REPLIES: ReplyList = { items: [], shown: false, loading: false, error: '' }

const UNREACHABLE = { ok: false, message: 'The server could not be reached.' } as const
const unreachable = () => UNREACHABLE

/** Named in changes, so the API does not broadcast them back to this tab. */
const socketId = () => getEcho()?.socketId()

/** Orders comments or replies as the API does: last written or edited first. */
function byLastChange(a: FileComment, b: FileComment): number {
    const changedAt = (comment: FileComment) => comment.edited_at ?? comment.created_at
    return changedAt(b).localeCompare(changedAt(a)) || b.id.localeCompare(a.id)
}

const toReplyAnnotation = ({ id, annotation, can_edit, can_delete }: FileComment) =>
    annotation ? [{ reply_id: id, can_edit, can_delete, annotation }] : []

/**
 * The comments on a file open in the PDF viewer. The annotations some of them have are drawn over the file,
 * which itself never changes, on each load, under the IDs the viewer first gave them. Once made, they cannot
 * be changed (syncfusion-viewer.tsx locks them), only deleted with their comment. Other people's changes are shown as they happen, as the API broadcasts them.
 *
 * Outside React, as the viewer's events are: components read it with `useSyncExternalStore`. Its methods
 * that save something resolve to an error message, or null when it was saved.
 */
export class CommentsStore {
    private state: CommentsState = {
        comments: [], drafts: [], loading: true, error: '', selectedId: null, deletingId: null, replyLists: {}, shows: 0,
    }
    /** What components see: without the comments of drafts whose request is not answered yet. */
    private snapshot = this.state
    private readonly listeners = new Set<() => void>()

    /** The comments whose reply form is open, the one used last at the end: a new mark goes with that reply. */
    private openReplies: string[] = []

    private viewer: PdfViewer | null = null
    private documentLoaded = false
    /** The saved annotations in the viewer, by its ID for them. */
    private readonly shown = new Set<string>()
    private drawTimer: ReturnType<typeof setTimeout> | undefined
    private isPointerDown = false
    private isRestoringSelection = false
    /** Annotations this code is removing from the viewer, whose remove event is not the user's doing. */
    private readonly removing = new Set<string>()

    private refreshing: Promise<void> | null = null
    /** The list being loaded may already be out of date: load it again before using it. */
    private isStale = false
    /** Which load of each comment's replies is the last: an earlier one answered late may miss newer replies. */
    private readonly lastReplyLoad = new Map<string, number>()
    /** The last load of each comment's replies, done or under way. */
    private readonly replyLoads = new Map<string, Promise<void>>()
    /** The annotation of the comment a link led to, until the viewer has it. */
    private linkedMark: string | null = null
    /** Goes up when a link is followed or the user picks something else: only the last of them counts. */
    private lastPick = 0

    /** @param initial The main comments sent with the page, shown until the first load is answered. */
    constructor(private readonly fileId: string, private readonly initial: Promise<FileComment[] | null>) {}

    subscribe = (listener: () => void) => {
        this.listeners.add(listener)
        return () => void this.listeners.delete(listener)
    }

    getSnapshot = (): CommentsState => this.snapshot

    private set(changes: Partial<CommentsState>) {
        this.state = { ...this.state, ...changes }
        this.snapshot = {
            ...this.state,
            comments: this.state.comments
                .filter(({ annotation }) => !annotation || !this.findDraft(annotation.viewer_id))
                .sort(byLastChange),
        }
        this.listeners.forEach((listener) => listener())
    }

    private patchComment(id: string, changes: Partial<FileComment>) {
        this.set({ comments: this.state.comments.map((c) => (c.id === id ? { ...c, ...changes } : c)) })
    }

    private patchDraft(viewerId: string, changes: Partial<AnnotationDraft>) {
        this.set({ drafts: this.state.drafts.map((d) => (d.viewerId === viewerId ? { ...d, ...changes } : d)) })
    }

    private dropDraft(viewerId: string) {
        this.set({ drafts: this.state.drafts.filter((d) => d.viewerId !== viewerId) })
    }

    private patchReplies(commentId: string, changes: Partial<ReplyList>) {
        const { replyLists } = this.state
        this.set({ replyLists: { ...replyLists, [commentId]: { ...(replyLists[commentId] ?? NO_REPLIES), ...changes } } })
    }

    /* ---------- While the page is shown ---------- */

    /** Loads the comments and follows their changes. Returns what stops it; it can then be started again. */
    start = () => {
        const listeners = new AbortController()
        const options = { signal: listeners.signal, capture: true }
        window.addEventListener('pointerdown', () => (this.isPointerDown = true), options)
        window.addEventListener('pointerup', () => (this.isPointerDown = false), options)
        window.addEventListener('pointercancel', () => (this.isPointerDown = false), options)
        window.addEventListener('keydown', blockViewerShortcuts, options)

        const stopComments = onFileCommentChanged((change) => {
            if (!change) return this.reloadAll()
            if (change.file_id !== this.fileId) return
            if (change.parent_id) this.reloadReplies(change.parent_id)
            this.refresh()
        })
        const stopShares = onFileShareChanged(({ file_id }) => {
            if (file_id === this.fileId) this.refresh()
        })
        this.showInitial()
        // All: changes are not listened to while Next.js hides the page. Also the first time: some may have
        // been made since the page was rendered, and going back can show a page rendered long ago.
        this.reloadAll()

        return () => {
            listeners.abort()
            stopComments()
            stopShares()
            this.isPointerDown = false
            this.set({ deletingId: null })
        }
    }

    /**
     * Draws the annotations in a viewer once it has loaded the file, and follows the user's. Returns what
     * detaches it, to call before destroying it.
     */
    attach(viewer: PdfViewer) {
        this.viewer = viewer

        const events = {
            documentLoad: this.onDocumentLoad,
            annotationAdd: this.onAnnotationAdd,
            annotationRemove: this.onAnnotationRemove,
            annotationSelect: this.onAnnotationSelect,
            pageClick: this.onPageClick,
        }
        for (const [name, handler] of Object.entries(events)) viewer.addEventListener(name, handler)

        return () => {
            for (const [name, handler] of Object.entries(events)) viewer.removeEventListener(name, handler)
            clearTimeout(this.drawTimer)
            this.viewer = null
            this.documentLoaded = false
            this.shown.clear()
            this.set({ drafts: [] }) // Their marks go with the viewer.
        }
    }

    /* ---------- Viewer ---------- */

    /** Every annotation on the file: the comments come with the ones of their replies, loaded or not. */
    private marks(): Mark[] {
        return this.state.comments.flatMap(({ id, annotation, reply_annotations }) => [
            ...(annotation ? [{ ...annotation, commentId: id, parentId: null }] : []),
            ...reply_annotations.map((reply) => ({
                ...reply.annotation,
                commentId: reply.reply_id,
                parentId: id,
            })),
        ])
    }

    private findMark(viewerId: string) {
        return this.marks().find((mark) => mark.viewer_id === viewerId)
    }

    private findDraft(viewerId: string) {
        return this.state.drafts.find((draft) => draft.viewerId === viewerId)
    }

    private capture(viewerId: string): CapturedAnnotation | null {
        const item = this.viewer?.annotationCollection?.find((a) => a.annotationId === viewerId)
        return item ? captureAnnotation(item) : null
    }

    private draw(items: CapturedAnnotation[]) {
        const { viewer } = this
        if (!viewer || items.length === 0) return
        const pageRotation = (pageIndex: number) => (viewer.viewerBase.pageSize[pageIndex]?.rotation ?? 0) * 90
        viewer.importAnnotation(toViewerImport(items, pageRotation))
        for (const item of items) this.shown.add(item.viewer_id)
    }

    private erase(viewerId: string) {
        this.removing.add(viewerId)
        this.viewer?.annotation.deleteAnnotationById(viewerId)
        this.removing.delete(viewerId)
        this.shown.delete(viewerId)
    }

    /**
     * Brings the viewer in line with the stored annotations, once both they and the document are there.
     *
     * Other people's changes come at any time, and the viewer drops what the user has selected when it draws
     * or removes an annotation: changes wait until a drag ends, removals also until no text is selected, and
     * the selected annotation is selected again.
     *
     * @param isOwnAction The user asked for the change, so it does not wait.
     */
    private updateViewer(isOwnAction = false) {
        clearTimeout(this.drawTimer)
        const { viewer } = this
        if (!viewer || this.state.loading || !this.documentLoaded) return

        const retryLater = () => {
            this.drawTimer = setTimeout(() => this.updateViewer(), DRAW_RETRY_MS)
        }
        if (this.isPointerDown && !isOwnAction) return retryLater()

        const selected = viewer.selectedItems.annotations?.[0]
        const marks = new Map(this.marks().map((mark) => [mark.viewer_id, mark]))
        const deleted = [...this.shown].filter((viewerId) => !marks.has(viewerId))
        if (deleted.length > 0) {
            if (viewer.textSelectionModule?.isTextSelection && !isOwnAction) retryLater()
            else deleted.forEach((viewerId) => this.erase(viewerId))
        }
        this.draw([...marks.values()].filter((mark) => !this.shown.has(mark.viewer_id) && !this.findDraft(mark.viewer_id)))

        const isStillThere = selected?.annotName && this.capture(selected.annotName)
        if (selected?.id && isStillThere && viewer.selectedItems.annotations?.length === 0) {
            this.isRestoringSelection = true
            viewer.select([selected.id], viewer.annotationSelectorSettings)
            this.isRestoringSelection = false
        }

        if (this.linkedMark && this.shown.has(this.linkedMark)) {
            const viewerId = this.linkedMark
            this.linkedMark = null
            viewer.annotation.selectAnnotation(viewerId)
        }
    }

    /* ---------- API ---------- */

    /**
     * Loads the comments and updates the viewer. Calls made meanwhile share one more load, so a burst of
     * changes takes few requests, and the last one always counts.
     */
    private refresh(): Promise<void> {
        this.isStale = true
        this.refreshing ??= this.loadLatest().finally(() => {
            this.refreshing = null
            this.set({ loading: false })
            this.updateViewer()
        })
        return this.refreshing
    }

    private async loadLatest() {
        let latest: FileComment[] = []
        while (this.isStale) {
            this.isStale = false
            const result = await listComments(this.fileId).catch(unreachable)
            if (!result.ok) {
                this.isStale = false
                this.set({ error: `Could not load the comments: ${result.message}` })
                return
            }
            latest = result.data
        }

        // What belonged to comments since deleted goes too, but a mark made for a reply to one is kept, for a new comment.
        const ids = new Set(latest.map(({ id }) => id))
        this.openReplies = this.openReplies.filter((id) => ids.has(id))
        this.set({
            comments: latest,
            error: '',
            replyLists: Object.fromEntries(Object.entries(this.state.replyLists).filter(([id]) => ids.has(id))),
            drafts: this.state.drafts.map((d) => (d.parentId && !ids.has(d.parentId) ? { ...d, parentId: null } : d)),
        })
    }

    private async showInitial() {
        let comments: FileComment[] | null
        try {
            // Not `.catch()`: on a promise React sends from the server, it returns nothing.
            comments = await this.initial
        } catch {
            return // The page was cut off: the load under way brings them.
        }
        if (!comments || !this.state.loading) return // Or a newer list is already shown.
        this.set({ comments, loading: false })
        this.updateViewer()
    }

    private reloadAll() {
        Object.keys(this.state.replyLists).forEach((id) => this.reloadReplies(id))
        this.refresh()
    }

    /** A change made here: a list being loaded may not have it yet. */
    private markChanged() {
        if (this.refreshing) this.isStale = true
    }

    /** Puts a comment just saved in the list. */
    private add(comment: FileComment) {
        this.dropLink()
        this.markChanged()
        this.set({
            comments: [...this.state.comments.filter((c) => c.id !== comment.id), comment],
            selectedId: comment.id,
        })
    }

    /** Adds a comment on the whole file. */
    async addComment(body: string): Promise<string | null> {
        const result = await addComment(this.fileId, { body }, socketId()).catch(unreachable)
        if (!result.ok) return result.message
        this.add(result.data)
        return null
    }

    /** Changes what a comment or reply says. */
    async editComment(commentId: string, body: string): Promise<string | null> {
        const result = await changeComment(this.fileId, commentId, body, socketId()).catch(unreachable)
        if (!result.ok) return result.message
        this.replace(result.data)
        return null
    }

    /** Saves an annotation just made, with its comment. An error shows on the draft. */
    async saveDraft(viewerId: string, body: string) {
        const annotation = this.capture(viewerId)
        if (!annotation || this.findDraft(viewerId)?.saving !== false) return
        this.patchDraft(viewerId, { saving: true, error: '' })
        const result = await addComment(this.fileId, { body, annotation }, socketId()).catch(unreachable)
        if (!result.ok) {
            this.patchDraft(viewerId, { saving: false, error: `Could not save the comment: ${result.message}` })
            return
        }
        this.add(result.data)
        this.settleDraft(annotation)
    }

    /** Turns a draft's mark into the one of the comment or reply just saved with it. */
    private settleDraft(annotation: CapturedAnnotation) {
        const viewerId = annotation.viewer_id
        if (this.findDraft(viewerId)) {
            this.shown.add(viewerId)
            this.dropDraft(viewerId)
        } else {
            // Removed from the document while it was being saved: it is drawn again.
            this.updateViewer()
        }
    }

    discardDraft(viewerId: string) {
        this.dropDraft(viewerId)
        this.erase(viewerId)
    }

    askDelete(commentId: string) {
        this.set({ deletingId: commentId })
    }

    cancelDelete() {
        this.set({ deletingId: null })
    }

    /** Deletes a comment with its mark and everyone's replies, or a single reply with its mark. */
    async confirmDelete(commentId: string) {
        const result = await removeComment(this.fileId, commentId, socketId()).catch(unreachable)
        if (this.state.deletingId === commentId) this.cancelDelete()
        if (!result.ok) {
            this.set({ error: `Could not delete the comment: ${result.message}` })
            return
        }
        const { replyLists } = this.state
        const parentId = Object.keys(replyLists).find((id) => replyLists[id].items.some((reply) => reply.id === commentId))
        await Promise.all([this.refresh(), parentId && this.loadReplies(parentId)])
        this.updateViewer(true)
    }

    /** Puts a comment or reply just changed in place of its earlier version. */
    private replace(comment: FileComment) {
        const replaceIn = (list: FileComment[]) => list.map((c) => (c.id === comment.id ? comment : c)).sort(byLastChange)
        if (!comment.parent_id) {
            this.markChanged()
            this.set({ comments: replaceIn(this.state.comments) })
            return
        }
        const replies = this.state.replyLists[comment.parent_id]
        if (replies) this.patchReplies(comment.parent_id, { items: replaceIn(replies.items) })
        this.putReplyAnnotation(comment)
        // The ones being loaded may not have the change yet.
        if (replies?.loading) this.loadReplies(comment.parent_id)
    }

    /* ---------- Replies ---------- */

    /** Puts a reply's annotation, just saved, with the ones its comment came with. */
    private putReplyAnnotation(reply: FileComment) {
        this.markChanged()
        const comment = this.state.comments.find((c) => c.id === reply.parent_id)
        if (!comment) return
        this.patchComment(comment.id, {
            reply_annotations: [
                ...comment.reply_annotations.filter(({ reply_id }) => reply_id !== reply.id),
                ...toReplyAnnotation(reply),
            ],
        })
    }

    /** Loads the replies to a comment, and shows them unless they are hidden meanwhile. */
    loadReplies(commentId: string): Promise<void> {
        const load = this.fetchReplies(commentId)
        this.replyLoads.set(commentId, load)
        return load
    }

    /** Waits for the last load of a comment's replies, including any started meanwhile. */
    private async repliesLoaded(commentId: string) {
        let load: Promise<void> | undefined
        do {
            load = this.replyLoads.get(commentId)
            await load
        } while (load !== this.replyLoads.get(commentId))
    }

    private async fetchReplies(commentId: string) {
        const load = (this.lastReplyLoad.get(commentId) ?? 0) + 1
        this.lastReplyLoad.set(commentId, load)
        this.patchReplies(commentId, { loading: true, error: '' })

        const result = await listComments(this.fileId, commentId).catch(unreachable)
        // The comment may also have been deleted.
        if (this.lastReplyLoad.get(commentId) !== load || !this.state.replyLists[commentId]) return
        if (result.ok) {
            const items = result.data
            this.patchReplies(commentId, { items, shown: items.length > 0, loading: false })
            this.patchComment(commentId, {
                reply_count: items.length,
                reply_annotations: items.flatMap(toReplyAnnotation),
            })
        } else {
            this.patchReplies(commentId, { loading: false, error: `Could not load the replies: ${result.message}` })
        }
        this.updateViewer()
    }

    toggleReplies(commentId: string) {
        const replies = this.state.replyLists[commentId]
        // Hiding them leaves their annotations in the document.
        if (replies?.shown) {
            this.lastReplyLoad.set(commentId, (this.lastReplyLoad.get(commentId) ?? 0) + 1) // Drops a load under way, which would show them.
            this.patchReplies(commentId, { shown: false, loading: false })
        } else if (!replies?.loading) {
            this.loadReplies(commentId)
        }
    }

    /** Reloads the replies to a comment if they are shown; their number comes with the comment. */
    private reloadReplies(commentId: string) {
        const replies = this.state.replyLists[commentId]
        if (replies?.shown || replies?.loading) this.loadReplies(commentId)
    }

    /** The reply form of a comment was opened, or is being used. */
    startReply(commentId: string) {
        this.openReplies = [...this.openReplies.filter((id) => id !== commentId), commentId]
    }

    /** The reply form of a comment was closed: a mark made for it goes too. */
    endReply(commentId: string) {
        this.openReplies = this.openReplies.filter((id) => id !== commentId)
        const draft = this.state.drafts.find((d) => d.parentId === commentId)
        if (draft) this.discardDraft(draft.viewerId)
    }

    /** Saves a reply, with the mark made for it, if any. */
    async saveReply(commentId: string, body: string): Promise<string | null> {
        const draft = this.state.drafts.find((d) => d.parentId === commentId)
        const annotation = (draft && this.capture(draft.viewerId)) ?? undefined
        if (draft) this.patchDraft(draft.viewerId, { saving: true })

        const result = await addComment(this.fileId, { body, parent_id: commentId, annotation }, socketId()).catch(unreachable)
        if (!result.ok) {
            if (draft) this.patchDraft(draft.viewerId, { saving: false })
            return result.message
        }
        const saved = result.data
        const others = this.state.replyLists[commentId]?.items.filter((reply) => reply.id !== saved.id) ?? []
        this.patchReplies(commentId, { items: [saved, ...others], shown: true })
        this.putReplyAnnotation(saved)
        this.dropLink()
        this.set({ selectedId: saved.id })
        if (annotation) this.settleDraft(annotation)
        // Loaded too, to show the other replies (and any new ones) around it.
        this.loadReplies(commentId)
        return null
    }

    /** Selects, in the panel, the comment or reply a mark is of, and shows the comment's replies, if any. */
    private reveal({ commentId, parentId }: Mark) {
        this.dropLink()
        this.set({ selectedId: commentId })
        const comment = this.state.comments.find((c) => c.id === (parentId ?? commentId))
        if (!comment || comment.reply_count === 0) return
        const replies = this.state.replyLists[comment.id]
        if (!replies?.shown && !replies?.loading) this.loadReplies(comment.id)
    }

    /**
     * Selects the comment or reply a link leads to, once it is loaded, in the panel and, if it has an annotation,
     * in the viewer. Does nothing if it is gone, or if the user picks something else before it is loaded.
     */
    async show(commentId: string, parentId: string | null) {
        const pick = this.dropLink()
        const isListed = () => this.state.comments.some(({ id }) => id === (parentId ?? commentId))
        if (!isListed()) await (this.refreshing ?? this.refresh())
        if (pick !== this.lastPick || !isListed()) return

        const findReply = () => parentId && this.state.replyLists[parentId]?.items.find(({ id }) => id === commentId)
        if (parentId) {
            if (!findReply() || !this.state.replyLists[parentId].shown) {
                this.loadReplies(parentId)
                await this.repliesLoaded(parentId)
            }
            if (pick !== this.lastPick || !findReply()) return
        }

        this.set({ selectedId: commentId, shows: this.state.shows + 1 })
        this.linkedMark = this.marks().find((mark) => mark.commentId === commentId)?.viewer_id ?? null
        this.updateViewer()
    }

    /** Forgets the link followed last, if what it leads to is not shown yet. */
    private dropLink(): number {
        this.linkedMark = null
        return ++this.lastPick
    }

    /** Selects a comment from the panel: the viewer scrolls to its annotation, if it has one. */
    select(comment: FileComment) {
        this.dropLink()
        this.set({ selectedId: comment.id })
        if (comment.annotation) this.viewer?.annotation.selectAnnotation(comment.annotation.viewer_id)
    }

    /* ---------- Viewer events ---------- */

    private onDocumentLoad = () => {
        this.documentLoaded = true
        this.shown.clear()
        this.updateViewer()
    }

    private onAnnotationAdd = ({ annotationId }: ViewerEvent) => {
        if (this.findMark(annotationId) || this.findDraft(annotationId)) return
        // The viewer adds it to its collection after this event.
        setTimeout(() => {
            if (!this.viewer) return
            const annotation = this.capture(annotationId)
            // Text boxes can no longer be made, only shown: one can still come from the touch toolbar or a paste.
            if (!annotation || annotation.type === 'text_box') return this.erase(annotationId)

            let parentId = this.openReplies.at(-1) ?? null
            const earlier = parentId ? this.state.drafts.find((d) => d.parentId === parentId) : undefined
            // A reply has one mark: a new one takes the place of the one before.
            if (earlier?.saving) parentId = null
            else if (earlier) this.discardDraft(earlier.viewerId)
            this.dropLink()
            this.set({
                drafts: [...this.state.drafts, { viewerId: annotationId, parentId, subject: annotation.text, saving: false, error: '' }],
                selectedId: annotationId,
            })
        })
    }

    /**
     * Annotations are only deleted from the panel, with their comment. The viewer still offers it in its
     * touch toolbar, which cannot be configured: a saved annotation comes back.
     */
    private onAnnotationRemove = ({ annotationId }: ViewerEvent) => {
        if (this.removing.has(annotationId)) return
        this.dropDraft(annotationId)
        const mark = this.findMark(annotationId)
        if (!mark) return
        setTimeout(() => this.draw([mark]))
        this.reveal(mark)
    }

    private onAnnotationSelect = ({ annotationId }: ViewerEvent) => {
        // The viewer selects an annotation to remove it.
        if (this.removing.has(annotationId) || this.isRestoringSelection) return
        const mark = this.findMark(annotationId)
        if (mark) this.set({ selectedId: mark.commentId })
        else if (this.findDraft(annotationId)) this.set({ selectedId: annotationId })
    }

    /**
     * A click on a mark shows its comment's replies. Selecting one is not enough to go by: the viewer has no
     * event for a click on the selected mark, and marks are also selected from the panel.
     */
    private onPageClick = ({ x, y, pageNumber }: PageClickEvent) => {
        const isClicked = (mark: Mark) =>
            mark.page_index === pageNumber - 1
            && mark.bounds.some((b) => x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height)
        // The viewer may only select it after this event.
        setTimeout(() => {
            const clicked = this.marks().filter(isClicked)
            const mark = clicked.find(({ commentId }) => commentId === this.state.selectedId) ?? clicked.at(-1)
            if (mark) this.reveal(mark)
        })
    }
}

/**
 * Undo would change the viewer without an event, leaving it out of step with what is saved. Delete and cut
 * would remove the selected annotation, which only the panel does.
 */
function blockViewerShortcuts(event: KeyboardEvent) {
    const isTyping = event.target instanceof Element && event.target.closest('input, textarea, [contenteditable]')
    const isBlocked = event.key === 'Delete' || ((event.ctrlKey || event.metaKey) && /^[zyx]$/i.test(event.key))
    if (isBlocked && !isTyping) {
        event.stopImmediatePropagation()
        event.preventDefault()
    }
}
