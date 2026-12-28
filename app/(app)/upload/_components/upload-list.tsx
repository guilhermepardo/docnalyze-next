'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useLayoutEffect, useState } from 'react'
import Button from '@/components/ui/button'
import ContextMenu from '@/components/ui/context-menu'
import UploadStatus from '@/components/ui/upload-status'
import { viewFileHref } from '@/lib/file-links'
import { forgetUpload, useUploads } from '@/lib/uploads'
import DeleteFileDialog from './delete-file-dialog'

/** The files uploaded since sign-in, newest first. */
export default function UploadList() {
    const router = useRouter()
    const uploads = useUploads()
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [notice, setNotice] = useState('')
    const [menu, setMenu] = useState<{ fileId: string, name: string, x: number, y: number } | null>(null)
    const closeMenu = useCallback(() => setMenu(null), [])

    // Next.js hides visited pages rather than unmounting them: an open dialog would keep the next page
    // from being clicked, and show again on going back.
    useLayoutEffect(() => () => {
        setDeletingId(null)
        setMenu(null)
    }, [])

    const deleting = uploads.find((upload) => upload.id === deletingId)

    return (
        <>
            {notice && <p role="status" className="mb-4 text-success wrap-anywhere">{notice}</p>}

            {uploads.length > 0 && (
                <ul aria-label="Uploaded files">
                    {uploads.map(({ id, name, folder, status, reason, fileId, stalled }) => (
                        <li
                            key={id}
                            // Only once the API has recorded the file: until then there is nothing to view.
                            onContextMenu={fileId ? (e) => {
                                e.preventDefault()
                                setMenu({ fileId, name, x: e.clientX, y: e.clientY })
                            } : undefined}
                            className="flex min-h-12 flex-wrap items-center gap-x-2 gap-y-1 border-b border-border py-1.5"
                        >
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

            {menu && (
                <ContextMenu
                    x={menu.x}
                    y={menu.y}
                    label={menu.name}
                    items={[{ label: 'View File', onSelect: () => router.push(viewFileHref(menu.fileId, menu.name, '/upload')) }]}
                    onClose={closeMenu}
                />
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
