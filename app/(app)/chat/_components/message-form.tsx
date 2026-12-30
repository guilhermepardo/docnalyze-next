'use client'

import { type KeyboardEvent, useId, useState } from 'react'
import Button from '@/components/ui/button'
import type { Result } from '@/lib/action-result'
import { useDraft } from '@/lib/chat-view'

/** The API's limit. */
const MAX_LENGTH = 5000

const UNREACHABLE = { ok: false, message: 'The server could not be reached.' } as const

type MessageFormProps = {
    /** Null for a new conversation. */
    conversationId: string | null
    onSend: (body: string) => Promise<Result<unknown>>
    /** Puts the cursor in the field when the form appears. */
    autoFocus?: boolean
}

/** Enter sends the message and Shift+Enter adds a line. What was written stays when it could not be sent. */
export default function MessageForm({ conversationId, onSend, autoFocus }: MessageFormProps) {
    const id = useId()
    const [body, setBody] = useDraft(conversationId)
    const [sending, setSending] = useState(false)
    const [error, setError] = useState('')
    const trimmed = body.trim()

    async function submit() {
        if (!trimmed || sending) return
        setSending(true)
        setError('')
        const result = await onSend(trimmed).catch(() => UNREACHABLE)
        if (result.ok) setBody('')
        else setError(`Could not send the message: ${result.message}`)
        setSending(false)
    }

    function onKeyDown(e: KeyboardEvent) {
        // While composing (e.g. Japanese), Enter only picks the suggested text.
        if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
        e.preventDefault()
        submit()
    }

    return (
        <form onSubmit={(e) => { e.preventDefault(); submit() }} className="mt-4 flex shrink-0 flex-col gap-1.5">
            {error && <p role="alert" className="text-sm wrap-anywhere text-danger">{error}</p>}
            <div className="flex items-end gap-2">
                <label htmlFor={id} className="sr-only">Message</label>
                <textarea
                    id={id}
                    rows={2}
                    autoFocus={autoFocus}
                    maxLength={MAX_LENGTH}
                    placeholder="Write a message"
                    // Not disabled, which would lose the focus.
                    readOnly={sending}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    onKeyDown={onKeyDown}
                    className="min-w-0 flex-1 resize-none rounded-md border border-field-border bg-field px-3 py-2 text-foreground outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-field-placeholder hover:not-focus:border-field-border-hover focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-accent-ring"
                />
                <Button type="submit" disabled={!trimmed || sending}>{sending ? 'Sending…' : 'Send'}</Button>
            </div>
        </form>
    )
}
