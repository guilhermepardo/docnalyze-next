'use client'

import { useEffect, useState } from 'react'
import Button from '@/components/ui/button'
import type { FileComment } from '@/lib/comments'
import CommentEntry from './comment-entry'
import CommentForm from './comment-form'
import CommentSkeleton from './comment-skeleton'
import type { AnnotationDraft, CommentsStore, ReplyList } from './comments-store'
import Quote from './quote'

/** The last line of each reply's skeleton; there are as many as replies, up to these. */
const SKELETON_LINES = ['w-3/4', 'w-1/2', 'w-2/3']

type CommentThreadProps = {
    store: CommentsStore
    comment: FileComment
    /** Undefined until they are first shown. */
    replies: ReplyList | undefined
    /** The mark made in the document for the reply being written. */
    replyDraft: AnnotationDraft | undefined
    /** The selected comment or reply, here or in another thread. */
    selectedId: string | null
    deletingId: string | null
}

/** A main comment and the replies to it, loaded when asked for. */
export default function CommentThread({ store, comment, replies, replyDraft, selectedId, deletingId }: CommentThreadProps) {
    const [replying, setReplying] = useState(false)

    return (
        <article
            data-comment-id={comment.id}
            onClick={() => store.select(comment)}
            className={`flex cursor-pointer flex-col gap-2 rounded-md border bg-background p-3 ${comment.id === selectedId ? 'border-primary ring-3 ring-primary-ring' : 'border-border'}`}
        >
            <CommentEntry store={store} comment={comment} deleting={comment.id === deletingId} onReply={() => setReplying(true)} />

            {replying && <ReplyForm store={store} commentId={comment.id} draft={replyDraft} onClose={() => setReplying(false)} />}

            {comment.reply_count > 0 && (
                <button
                    type="button"
                    aria-expanded={replies?.shown ?? false}
                    onClick={(e) => { e.stopPropagation(); store.toggleReplies(comment.id) }}
                    className="cursor-pointer self-start rounded-sm text-sm font-semibold hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-ring"
                >
                    {replies?.shown ? 'Hide replies' : `Show replies (${comment.reply_count})`}
                </button>
            )}
            {replies?.error && <p role="alert" className="text-sm wrap-anywhere text-danger">{replies.error}</p>}

            {replies?.loading && !replies.shown && (
                <div role="status" className="flex flex-col gap-3 border-l border-border pl-3">
                    <span className="sr-only">Loading replies…</span>
                    {SKELETON_LINES.slice(0, comment.reply_count).map((lastLine) => <CommentSkeleton key={lastLine} lastLine={lastLine} />)}
                </div>
            )}
            {replies?.shown && (
                <ul aria-label="Replies" onClick={(e) => e.stopPropagation()} className="flex cursor-default flex-col gap-3 border-l border-border pl-3">
                    {replies.items.map((reply) => (
                        <li
                            key={reply.id}
                            data-comment-id={reply.id}
                            className={reply.id === selectedId ? 'rounded-xs outline-2 outline-offset-4 outline-primary' : undefined}
                        >
                            <CommentEntry store={store} comment={reply} deleting={reply.id === deletingId} />
                        </li>
                    ))}
                </ul>
            )}
        </article>
    )
}

type ReplyFormProps = { store: CommentsStore, commentId: string, draft: AnnotationDraft | undefined, onClose: () => void }

/** Open for as long as it is mounted: text marked in the document meanwhile goes with the reply. */
function ReplyForm({ store, commentId, draft, onClose }: ReplyFormProps) {
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        store.startReply(commentId)
        return () => store.endReply(commentId)
    }, [store, commentId])

    async function save(body: string) {
        setSaving(true)
        setError('')
        const message = await store.saveReply(commentId, body)
        setSaving(false)
        if (message) setError(`Could not save the reply: ${message}`)
        else onClose()
    }

    return (
        <div
            data-comment-id={draft?.viewerId}
            onClick={(e) => e.stopPropagation()}
            // With several open, a new mark goes with the one used last.
            onFocus={() => store.startReply(commentId)}
            className="flex cursor-default flex-col gap-2"
        >
            {draft ? (
                <div className="flex items-start gap-3">
                    <Quote text={draft.subject} />
                    <Button variant="secondary" size="sm" disabled={saving} onClick={() => store.discardDraft(draft.viewerId)}>Remove mark</Button>
                </div>
            ) : (
                <p className="text-sm opacity-75">To reply about a part of the document, mark it there now.</p>
            )}
            <CommentForm label="Reply" submitLabel="Reply" saving={saving} error={error} autoFocus onSubmit={save} onCancel={onClose} />
        </div>
    )
}
