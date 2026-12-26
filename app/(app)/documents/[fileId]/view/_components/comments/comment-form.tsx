'use client'

import { type KeyboardEvent, useId, useState } from 'react'
import Button from '@/components/ui/button'

/** The API's limit. */
const MAX_LENGTH = 5000

type CommentFormProps = {
    label: string
    submitLabel: string
    initial?: string
    saving: boolean
    error?: string
    /** Puts the cursor in the field when the form appears. */
    autoFocus?: boolean
    onSubmit: (body: string) => void
    onCancel: () => void
}

/** A text field with a save and a cancel button, for a new comment, a reply, or changing either. */
export default function CommentForm({ label, submitLabel, initial = '', saving, error, autoFocus, onSubmit, onCancel }: CommentFormProps) {
    const id = useId()
    const [body, setBody] = useState(initial)
    const trimmed = body.trim()

    function submit() {
        if (trimmed && !saving) onSubmit(trimmed)
    }

    function onKeyDown(e: KeyboardEvent) {
        e.stopPropagation() // The PDF viewer listens to the whole window for its shortcuts.
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault()
            submit()
        }
    }

    return (
        <form onSubmit={(e) => { e.preventDefault(); submit() }} className="flex flex-col gap-1.5">
            <label htmlFor={id} className="text-sm opacity-75">{label}</label>
            <textarea
                id={id}
                rows={3}
                maxLength={MAX_LENGTH}
                autoFocus={autoFocus}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                onKeyDown={onKeyDown}
                className="w-full resize-y rounded-md border border-field-border bg-field px-3 py-2 text-foreground outline-none transition-[border-color,box-shadow] duration-150 hover:not-focus:border-field-border-hover focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-accent-ring"
            />
            {error && <p role="alert" className="text-sm wrap-anywhere text-danger">{error}</p>}
            <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={!trimmed || saving}>{saving ? 'Saving…' : submitLabel}</Button>
                <Button variant="secondary" size="sm" disabled={saving} onClick={onCancel}>Cancel</Button>
            </div>
        </form>
    )
}
