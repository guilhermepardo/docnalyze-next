'use client'

import { type SubmitEvent, useEffect, useId, useRef, useState } from 'react'
import Button from '@/components/ui/button'
import type { Result } from '@/lib/action-result'
import { addFolder, changeFolderPath, removeFolder } from '../actions'
import { UNREACHABLE } from '../documents-store'
import type { FolderRow } from '../rows'

export type FolderDialogProps =
    /** `folder` is where the new one goes; null for the root folder. */
    | { action: 'create', folder: FolderRow | null }
    | { action: 'rename' | 'delete', folder: FolderRow }

/** What the API accepts: letters, digits, "_", "-", "." and single spaces between them. */
const NAME_PATTERN = /^(?!\.{1,2}$)[\p{L}\p{N}_.-]+(?: [\p{L}\p{N}_.-]+)*$/u
const NAME_RULES = 'Use only letters, numbers, single spaces, and the characters - _ .'

/** Open for as long as it is mounted. */
export default function FolderDialog({ onDone, onClose, ...props }: FolderDialogProps & {
    /** The API made the change. */
    onDone: () => void
    onClose: () => void
}) {
    const { action, folder } = props
    const id = useId()
    const dialog = useRef<HTMLDialogElement>(null)
    const input = useRef<HTMLInputElement>(null)
    const [name, setName] = useState(action === 'rename' ? folder.name : '')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        if (!dialog.current?.open) dialog.current?.showModal()
        input.current?.focus()
        input.current?.select()
    }, [])

    async function submit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        const newName = name.trim()
        if (action !== 'delete') {
            if (!newName) return setError('Enter a folder name.')
            if (!NAME_PATTERN.test(newName)) return setError(NAME_RULES)
            if (action === 'rename' && newName === folder.name) return dialog.current?.close()
        }

        setSaving(true)
        setError('')
        const result = await save(props, newName).catch(() => UNREACHABLE)
        setSaving(false)

        if (result.ok) onDone()
        else setError(result.message)
    }

    const title = action === 'rename' ? 'Rename folder'
        : action === 'delete' ? 'Delete folder'
        : folder ? `Create folder in "${folder.name}"` : 'Create folder'

    return (
        <dialog
            ref={dialog}
            aria-labelledby={`${id}-title`}
            onCancel={(e) => saving && e.preventDefault()}
            onClose={onClose}
            className="m-auto w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-background p-5 text-foreground backdrop:bg-black/50"
        >
            <h2 id={`${id}-title`} className="mb-2 text-lg font-semibold wrap-anywhere text-heading">{title}</h2>

            <form onSubmit={submit}>
                {action === 'delete' ? (
                    <p className="wrap-anywhere">Delete &quot;{folder.name}&quot;? Only empty folders can be deleted.</p>
                ) : (
                    <label className="flex flex-col gap-1.5 text-sm">
                        Folder name
                        <input
                            ref={input}
                            value={name}
                            maxLength={255}
                            autoComplete="off"
                            readOnly={saving}
                            aria-invalid={error ? true : undefined}
                            aria-describedby={error ? `${id}-error` : undefined}
                            onChange={(e) => setName(e.target.value)}
                            className="h-10 w-full rounded-md border border-field-border bg-field px-3 text-base text-foreground outline-none transition-[border-color,box-shadow] duration-150 hover:not-focus:border-field-border-hover focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-accent-ring"
                        />
                    </label>
                )}
                {error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm wrap-anywhere text-danger">{error}</p>}

                <div className="mt-5 flex justify-end gap-2">
                    <Button variant="secondary" size="sm" disabled={saving} onClick={() => dialog.current?.close()}>Cancel</Button>
                    <Button type="submit" size="sm" disabled={saving}>
                        {action === 'delete' ? (saving ? 'Deleting…' : 'Delete') : (saving ? 'Saving…' : 'Save')}
                    </Button>
                </div>
            </form>
        </dialog>
    )
}

function save({ action, folder }: FolderDialogProps, name: string): Promise<Result<void>> {
    if (action === 'create') return addFolder(folder ? `${folder.path}/${name}` : name)
    if (action === 'delete') return removeFolder(folder.path)
    return changeFolderPath(folder.path, folder.path.slice(0, -folder.name.length) + name)
}
