'use client'

import { useEffect, useRef, useState } from 'react'
import Button from '@/components/ui/button'
import { deleteFile } from '../actions'

type DeleteFileDialogProps = {
    fileId: string
    name: string
    onDeleted: () => void
    onClose: () => void
}

/** Open for as long as it is mounted. */
export default function DeleteFileDialog({ fileId, name, onDeleted, onClose }: DeleteFileDialogProps) {
    const dialog = useRef<HTMLDialogElement>(null)
    const [deleting, setDeleting] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        if (!dialog.current?.open) dialog.current?.showModal()
    }, [])

    async function confirm() {
        setDeleting(true)
        setError('')
        const result = await deleteFile(fileId).catch(() => null)
        setDeleting(false)

        if (result?.ok) onDeleted()
        else setError(result?.message ?? 'The server could not be reached.')
    }

    return (
        <dialog
            ref={dialog}
            aria-labelledby="delete-file-title"
            onCancel={(e) => deleting && e.preventDefault()}
            onClose={onClose}
            className="m-auto w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-background p-5 text-foreground backdrop:bg-black/50"
        >
            <h2 id="delete-file-title" className="mb-2 text-lg font-semibold text-heading">Delete file</h2>
            <p className="wrap-anywhere">
                Delete &quot;{name}&quot;? It is removed for everyone it is shared with, and cannot be undone.
            </p>
            {error && <p role="alert" className="mt-2 text-danger">Could not delete the file: {error}</p>}

            <div className="mt-5 flex justify-end gap-2">
                <Button variant="secondary" size="sm" disabled={deleting} onClick={() => dialog.current?.close()}>Cancel</Button>
                <Button size="sm" disabled={deleting} onClick={confirm}>{deleting ? 'Deleting…' : 'Delete'}</Button>
            </div>
        </dialog>
    )
}
