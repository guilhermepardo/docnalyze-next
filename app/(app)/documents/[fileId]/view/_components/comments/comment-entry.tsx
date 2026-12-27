'use client'

import { useState } from 'react'
import Button from '@/components/ui/button'
import LocalDateTime from '@/components/ui/local-date-time'
import type { FileComment } from '@/lib/comments'
import { fullName } from '@/lib/user-names'
import CommentForm from './comment-form'
import type { CommentsStore } from './comments-store'
import Quote from './quote'

/** Outlines on a 24 x 24 grid. */
const ICONS = {
    reply: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 6 6v5',
    edit: 'M4 20h4L19 9l-4-4L4 16zM12.5 7.5l4 4',
    delete: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
}

type CommentEntryProps = {
    store: CommentsStore
    /** A main comment or a reply. */
    comment: FileComment
    /** Whether to ask for confirmation to delete it. */
    deleting: boolean
    /** Left out for replies: they have none of their own. */
    onReply?: () => void
}

/** A comment or reply: what it is about, who wrote it and what it says, and what the user can do with it. */
export default function CommentEntry({ store, comment, deleting, onReply }: CommentEntryProps) {
    const { id, annotation, author, body, can_edit, can_delete } = comment
    const kind = comment.parent_id ? 'reply' : 'comment'
    const [form, setForm] = useState<{ saving: boolean, error: string } | null>(null)
    const [isDeletePending, setDeletePending] = useState(false)

    async function save(text: string) {
        setForm({ saving: true, error: '' })
        const error = await store.editComment(id, text)
        setForm(error ? { saving: false, error: `Could not save: ${error}` } : null)
    }

    async function confirmDelete() {
        setDeletePending(true)
        await store.confirmDelete(id)
        setDeletePending(false)
    }

    return (
        <div className="flex flex-col gap-2">
            {annotation && (
                <button
                    type="button"
                    title={`Show in document, page ${annotation.page_index + 1}`}
                    onClick={(e) => { e.stopPropagation(); store.select(comment) }}
                    className="flex cursor-pointer items-baseline gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-ring"
                >
                    <Quote text={annotation.text} />
                    <span className="shrink-0 text-sm opacity-75">Page {annotation.page_index + 1}</span>
                </button>
            )}

            <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <strong className="text-base font-semibold wrap-anywhere text-heading">{fullName(author)}</strong>
                <span className="opacity-75">
                    <LocalDateTime iso={comment.created_at} />{comment.edited_at && ' (edited)'}
                </span>
            </p>

            {form ? (
                <div onClick={(e) => e.stopPropagation()}>
                    <CommentForm
                        label={`Edit ${kind}`}
                        submitLabel="Save"
                        initial={body}
                        saving={form.saving}
                        error={form.error}
                        autoFocus
                        onSubmit={save}
                        onCancel={() => setForm(null)}
                    />
                </div>
            ) : (
                <p className="whitespace-pre-wrap wrap-anywhere">{body}</p>
            )}

            {deleting ? (
                <div role="alertdialog" aria-label={`Delete ${kind}`} onClick={(e) => e.stopPropagation()} className="flex flex-col gap-2 text-sm">
                    <p>{deleteQuestion(comment)}</p>
                    <div className="flex gap-2">
                        <Button variant="danger" size="sm" disabled={isDeletePending} onClick={confirmDelete}>
                            {isDeletePending ? 'Deleting…' : 'Delete'}
                        </Button>
                        <Button variant="secondary" size="sm" disabled={isDeletePending} onClick={() => store.cancelDelete()}>Cancel</Button>
                    </div>
                </div>
            ) : !form && (onReply || can_edit || can_delete) && (
                // The margin lines the first icon, not its button's edge, up with the text above.
                <div onClick={(e) => e.stopPropagation()} className="-ml-1.75 flex gap-1">
                    {onReply && <IconButton icon="reply" label="Reply" onClick={onReply} />}
                    {can_edit && <IconButton icon="edit" label={`Edit ${kind}`} onClick={() => setForm({ saving: false, error: '' })} />}
                    {can_delete && <IconButton icon="delete" label={`Delete ${kind}`} onClick={() => store.askDelete(id)} />}
                </div>
            )}
        </div>
    )
}

/** Names everything that goes with the comment. */
function deleteQuestion({ parent_id, annotation, reply_count }: FileComment): string {
    const parts = [parent_id ? 'this reply' : 'this comment']
    if (annotation) parts.push('its mark in the document')
    if (reply_count > 0) parts.push(reply_count === 1 ? 'its reply' : `its ${reply_count} replies`)
    const last = parts.pop()
    return `Delete ${parts.length > 0 ? `${parts.join(', ')} and ${last}` : last}?`
}

function IconButton({ icon, label, onClick }: { icon: keyof typeof ICONS, label: string, onClick: () => void }) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            onClick={onClick}
            className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-ring ${icon === 'delete' ? 'text-danger hover:bg-danger-ring' : 'hover:bg-background-mute'}`}
        >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4.5 fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round">
                <path d={ICONS[icon]} />
            </svg>
        </button>
    )
}
