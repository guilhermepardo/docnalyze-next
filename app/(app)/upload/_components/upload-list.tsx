'use client'

import { useState } from 'react'
import { forgetUpload, useUploads } from '@/lib/uploads'
import Button from './button'
import DeleteFileDialog from './delete-file-dialog'
import UploadStatus from './upload-status'

/** The files uploaded since sign-in, newest first. */
export default function UploadList() {
    const uploads = useUploads()
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [notice, setNotice] = useState('')

    const deleting = uploads.find((upload) => upload.id === deletingId)

    return (
        <>
            {notice && <p role="status" className="mb-4 text-success wrap-anywhere">{notice}</p>}

            {uploads.length > 0 && (
                <ul aria-label="Uploaded files">
                    {uploads.map(({ id, name, folder, status, reason, fileId, stalled }) => (
                        <li key={id} className="flex min-h-12 flex-wrap items-center gap-x-2 gap-y-1 border-b border-border py-1.5">
                            <span className="wrap-anywhere">{name}</span>
                            <span className="opacity-75 wrap-anywhere">in {folder ?? 'My files (root folder)'}</span>
                            <UploadStatus status={status} />
                            {reason && <span className="text-sm text-danger wrap-anywhere">{reason}</span>}
                            {status === 'processing' && stalled && (
                                <span className="text-sm opacity-75">
                                    Taking longer than usual: it will show in the folder once ready.
                                </span>
                            )}
                            {fileId && (
                                <span className="ml-auto">
                                    <Button
                                        variant="danger"
                                        size="sm"
                                        aria-label={`Delete ${name}`}
                                        onClick={() => { setNotice(''); setDeletingId(id) }}
                                    >
                                        Delete
                                    </Button>
                                </span>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {deleting?.fileId && (
                <DeleteFileDialog
                    fileId={deleting.fileId}
                    name={deleting.name}
                    onDeleted={() => {
                        setNotice(`"${deleting.name}" was deleted.`)
                        setDeletingId(null)
                        forgetUpload(deleting.id)
                    }}
                    onClose={() => setDeletingId(null)}
                />
            )}
        </>
    )
}
