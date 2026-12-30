'use client'

import { type ChangeEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Button from '@/components/ui/button'
import type { Result } from '@/lib/action-result'
import { forgetUpload, useUploads } from '@/lib/uploads'
import { ACCEPTED_FILES, uploadFiles } from '../../upload/upload-files'
import { changeFolderPath, moveFileTo } from '../actions'
import { DocumentsStore, isLoaded, UNREACHABLE, useDocuments } from '../documents-store'
import { type DocumentRow, type FolderRow, toLines, type Tree } from '../rows'
import { DocumentsTableSkeleton } from './documents-skeleton'
import DocumentsTable from './documents-table'
import FolderDialog, { type FolderDialogProps } from './folder-dialog'

/** The user's folders and files as a tree, with everything they can do to them. */
export default function DocumentManager({ initial }: { initial: Result<Tree> }) {
    const [store] = useState(() => new DocumentsStore(initial))
    const documents = useDocuments(store)
    const uploads = useUploads()
    const loaded = isLoaded(documents)

    const [dialog, setDialog] = useState<FolderDialogProps | null>(null)
    const [moving, setMoving] = useState(false)

    const fileInput = useRef<HTMLInputElement>(null)
    /** Where the files being picked go; null for the root folder. */
    const uploadFolder = useRef<FolderRow | null>(null)
    const [uploading, setUploading] = useState(false)
    const [uploadErrors, setUploadErrors] = useState<string[]>([])

    // As text, so that it only changes when an upload is processed or forgotten.
    const processedUploads = uploads.filter(({ status }) => status === 'processed').map(({ id }) => id).join()
    // Their result may have been missed, and the file be listed already.
    const stalledCount = uploads.filter(({ stalled }) => stalled).length

    const reload = useCallback(
        (alsoOpen?: FolderRow | null) => store.reload(processedUploads.split(','), alsoOpen),
        [store, processedUploads],
    )

    // Not when the page first shows: it comes with its data. Then whenever an upload is processed or
    // stalls, and when a hidden page is shown again, since anything may have changed meanwhile.
    const isFirstRun = useRef(true)
    useEffect(() => {
        if (!isFirstRun.current) reload()
        isFirstRun.current = false
    }, [reload, stalledCount])

    // Next.js hides visited pages rather than unmounting them: without this, going back would show the dialog again.
    useLayoutEffect(() => () => setDialog(null), [])

    function pickFiles(folder: FolderRow | null) {
        uploadFolder.current = folder
        fileInput.current?.click()
    }

    async function upload(e: ChangeEvent<HTMLInputElement>) {
        const files = Array.from(e.target.files ?? [])
        e.target.value = '' // So picking the same file again still fires a change.
        if (!files.length) return

        const folder = uploadFolder.current
        if (folder) store.open(folder)
        setUploadErrors([])
        setUploading(true)
        setUploadErrors(await uploadFiles(files, folder?.path))
        setUploading(false)
    }

    async function move(row: DocumentRow, destination: FolderRow | null) {
        store.setError('')
        setMoving(true)
        const request = row.kind === 'file'
            ? moveFileTo(row.id, destination?.path ?? null)
            : changeFolderPath(row.path, destination ? `${destination.path}/${row.name}` : row.name)
        const result = await request.catch(() => UNREACHABLE)
        if (result.ok) await reload(destination)
        else store.setError(`Could not move "${row.name}": ${result.message}`)
        setMoving(false)
    }

    const lines = loaded ? toLines(documents, uploads) : []

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <Button disabled={!loaded} onClick={() => setDialog({ action: 'create', folder: null })}>
                    {/* A folder with a plus. */}
                    <ButtonIcon path="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 10v6M9 13h6" />
                    Create Folder
                </Button>
                <input
                    ref={fileInput}
                    type="file"
                    multiple
                    accept={ACCEPTED_FILES}
                    onChange={upload}
                    aria-label="Files to upload"
                    hidden
                />
                <Button disabled={!loaded || uploading} onClick={() => pickFiles(null)}>
                    {/* The sidebar's upload icon. */}
                    <ButtonIcon path="M12 16V4M7 9l5-5 5 5M4 20h16" />
                    {uploading ? 'Uploading…' : 'Upload File'}
                </Button>
                <p role="status" className="ml-2 opacity-75">{moving && 'Moving…'}</p>
            </div>

            {documents.error && (
                <p role="alert" className="mb-4 flex flex-wrap items-center gap-2 wrap-anywhere text-danger">
                    {documents.error}
                    {!loaded && (
                        <Button variant="secondary" size="sm" onClick={() => { store.setError(''); reload() }}>Try again</Button>
                    )}
                </p>
            )}
            {!loaded && !documents.error && <DocumentsTableSkeleton />}

            {uploadErrors.length > 0 && (
                <ul role="alert" className="mb-4 text-danger">
                    {uploadErrors.map((error, i) => <li key={i} className="wrap-anywhere">{error}</li>)}
                </ul>
            )}

            {loaded && (lines.length > 0 ? (
                <DocumentsTable
                    lines={lines}
                    canMove={!moving}
                    canUpload={!uploading}
                    onToggle={(folder, open) => open ? store.open(folder) : store.close(folder)}
                    onMove={move}
                    onUpload={pickFiles}
                    onFolderAction={(action, folder) => setDialog({ action, folder })}
                    onForgetUpload={forgetUpload}
                />
            ) : <p>No folders or files yet.</p>)}

            {dialog && (
                <FolderDialog
                    {...dialog}
                    onDone={() => {
                        setDialog(null)
                        store.setError('')
                        reload(dialog.action === 'create' ? dialog.folder : null)
                    }}
                    onClose={() => setDialog(null)}
                />
            )}
        </>
    )
}

function ButtonIcon({ path }: { path: string }) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="mr-2 size-[18px] fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round">
            <path d={path} />
        </svg>
    )
}
