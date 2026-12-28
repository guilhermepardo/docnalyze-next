'use client'

import { type CSSProperties, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Button from '@/components/ui/button'
import Skeleton from '@/components/ui/skeleton'
import CommentForm from './comment-form'
import CommentThread from './comment-thread'
import type { CommentsStore } from './comments-store'
import Quote from './quote'

/**
 * The comments on a file, beside the viewer: first the annotations just made, which need a comment to be
 * saved, then the saved comments. One made while writing a reply is shown with that reply instead.
 */
export default function CommentsPanel({ store, className, style }: { store: CommentsStore, className: string, style: CSSProperties }) {
    const { comments, drafts, loading, error, selectedId, deletingId, replyLists, shows } = useSyncExternalStore(
        store.subscribe, store.getSnapshot, store.getSnapshot,
    )
    const commentDrafts = drafts.filter(({ parentId }) => !parentId)
    /** The open form for a comment on the whole file. */
    const [form, setForm] = useState<{ saving: boolean, error: string } | null>(null)

    async function add(body: string) {
        setForm({ saving: true, error: '' })
        const message = await store.addComment(body)
        setForm(message ? { saving: false, error: `Could not save the comment: ${message}` } : null)
    }

    // Brings what was just added, clicked in the document, or linked to, into view: for a reply, once it is listed.
    const panel = useRef<HTMLElement>(null)
    const isListedReply = Object.values(replyLists).some(({ shown, items }) => shown && items.some(({ id }) => id === selectedId))
    useEffect(() => {
        if (!selectedId) return
        panel.current?.querySelector(`[data-comment-id="${CSS.escape(selectedId)}"]`)?.scrollIntoView({ block: 'nearest' })
    }, [selectedId, isListedReply, shows])

    return (
        <aside
            ref={panel}
            aria-label="Comments"
            style={style}
            className={`flex flex-col gap-3 overflow-y-auto rounded-md border border-border bg-background-soft p-4 *:shrink-0 ${className}`}
        >
            <header className="flex min-h-8 items-center justify-between gap-3">
                <h2 className="text-xl font-semibold text-heading">Comments</h2>
                {!form && <Button size="sm" onClick={() => setForm({ saving: false, error: '' })}>Add comment</Button>}
            </header>
            {error && <p role="alert" className="text-sm wrap-anywhere text-danger">{error}</p>}

            {form && (
                <div className="rounded-md border border-primary bg-background p-3">
                    <CommentForm
                        label="Comment on the whole file"
                        submitLabel="Save comment"
                        saving={form.saving}
                        error={form.error}
                        autoFocus
                        onSubmit={add}
                        onCancel={() => setForm(null)}
                    />
                </div>
            )}

            {commentDrafts.map(({ viewerId, subject, saving, error }) => (
                <div key={viewerId} data-comment-id={viewerId} className="flex flex-col gap-2 rounded-md border border-primary bg-background p-3">
                    <Quote text={subject} />
                    <CommentForm
                        label="Comment"
                        submitLabel="Save comment"
                        saving={saving}
                        error={error}
                        onSubmit={(body) => store.saveDraft(viewerId, body)}
                        onCancel={() => store.discardDraft(viewerId)}
                    />
                </div>
            ))}

            {loading ? (
                <CommentsSkeleton />
            ) : !error && comments.length === 0 && commentDrafts.length === 0 && !form && (
                <p className="text-sm opacity-75">
                    No comments yet. Add one on the whole file, or mark text in the document to comment on that part.
                </p>
            )}

            {comments.map((comment) => (
                <CommentThread
                    key={comment.id}
                    store={store}
                    comment={comment}
                    replies={replyLists[comment.id]}
                    replyDraft={drafts.find(({ parentId }) => parentId === comment.id)}
                    selectedId={selectedId}
                    deletingId={deletingId}
                />
            ))}
        </aside>
    )
}

/** Stands in for the first comments, in the shape of a thread: author and date, text, and buttons. */
function CommentsSkeleton() {
    return (
        <div role="status" className="flex flex-col gap-3">
            <span className="sr-only">Loading comments…</span>
            {['w-3/4', 'w-1/2', 'w-2/3'].map((lastLine) => (
                <div key={lastLine} className="flex flex-col gap-3 rounded-md border border-border bg-background p-3">
                    <div className="flex items-center gap-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-28" />
                    </div>
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className={`h-4 ${lastLine}`} />
                    <Skeleton className="size-5" />
                </div>
            ))}
        </div>
    )
}
