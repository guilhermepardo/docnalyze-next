'use client'

import { useRouter } from 'next/navigation'
import { type ChangeEvent, useRef, useState, useTransition } from 'react'
import Button from '@/components/ui/button'
import type { Result } from '@/lib/action-result'
import type { FolderOption } from '@/lib/folders'
import { listSubfolders } from '../actions'
import { ACCEPTED_FILES, uploadFiles } from '../upload-files'
import FolderSelect from './folder-select'
import FolderSelectSkeleton from './folder-select-skeleton'

/** A folder picked in one of the dropdowns; `subfolders` is null until they are loaded. */
type ChosenFolder = FolderOption & { subfolders: Result<FolderOption[]> | null }

export default function UploadForm({ rootFolders }: { rootFolders: Result<FolderOption[]> }) {
    const router = useRouter()
    const [refreshing, startRefresh] = useTransition()
    const fileInput = useRef<HTMLInputElement>(null)

    const [lastChosen, setChosen] = useState<ChosenFolder[]>([])
    const [uploading, setUploading] = useState(false)
    const [errors, setErrors] = useState<string[]>([])

    // Next.js keeps the choice while the page is hidden, but the folder may be renamed, moved or deleted meanwhile.
    const isStillListed = rootFolders.ok && rootFolders.data.some(({ path }) => path === lastChosen[0]?.path)
    /** From the root folder down; the last one is where files go (the root folder when empty). */
    const chosen = isStillListed ? lastChosen : []
    const destination = chosen.at(-1)
    const lastFolders = destination ? destination.subfolders : rootFolders
    const loading = refreshing || lastFolders === null

    // One dropdown for the root folder, and one more for every chosen folder that has subfolders.
    const levels = [{ name: null, subfolders: rootFolders }, ...chosen]
        .map(({ name, subfolders }) => ({ name, folders: subfolders?.ok ? subfolders.data : [] }))
        .filter(({ name, folders }) => name === null || folders.length > 0)

    async function chooseFolder(level: number, folder: FolderOption | undefined) {
        const parents = chosen.slice(0, level)
        if (!folder) return setChosen(parents)

        const picked: ChosenFolder = { path: folder.path, name: folder.name, subfolders: null }
        setChosen([...parents, picked])

        const subfolders = await listSubfolders(folder.path)
            .catch(() => ({ ok: false as const, message: 'The server could not be reached.' }))
        // Ignored when another folder was picked meanwhile.
        setChosen((current) => current.at(-1) === picked ? [...parents, { ...picked, subfolders }] : current)
    }

    function retryFolders() {
        if (destination) chooseFolder(chosen.length - 1, destination)
        else startRefresh(() => router.refresh())
    }

    async function handleFiles(e: ChangeEvent<HTMLInputElement>) {
        const files = Array.from(e.target.files ?? [])
        e.target.value = '' // So picking the same file again still fires a change.
        if (!files.length) return

        setErrors([])
        setUploading(true)
        setErrors(await uploadFiles(files, destination?.path))
        setUploading(false)
    }

    return (
        <>
            <div className="mb-4 flex flex-wrap items-end gap-x-4 gap-y-2">
                {/* Refreshing loads the root folder's dropdown again, the only one there is then. */}
                {!refreshing && levels.map(({ name, folders }, level) => (
                    <FolderSelect
                        key={chosen[level - 1]?.path ?? ''}
                        label={name === null ? 'Upload to' : `Subfolder of "${name}"`}
                        hereLabel={name === null ? 'My files (root folder)' : `Directly in "${name}"`}
                        folders={folders}
                        value={chosen[level]?.path ?? ''}
                        disabled={uploading}
                        onChange={(folder) => chooseFolder(level, folder)}
                    />
                ))}
                {loading && <FolderSelectSkeleton />}

                <input
                    ref={fileInput}
                    type="file"
                    multiple
                    accept={ACCEPTED_FILES}
                    onChange={handleFiles}
                    aria-label="Files to upload"
                    hidden
                />
                <Button disabled={uploading} onClick={() => fileInput.current?.click()}>
                    {uploading ? 'Uploading…' : 'Upload files'}
                </Button>
            </div>

            <p className="mb-4 text-sm opacity-75">PDF files, up to 20 MB each.</p>

            <p role="status" className="sr-only">{loading && 'Loading folders…'}</p>

            {!loading && lastFolders?.ok === false && (
                <p role="alert" className="mb-4 flex flex-wrap items-center gap-2 text-danger">
                    Could not load {destination ? `the subfolders of "${destination.name}"` : 'your folders'}: {lastFolders.message}
                    <Button variant="secondary" size="sm" onClick={retryFolders}>Try again</Button>
                </p>
            )}

            {errors.length > 0 && (
                <ul role="alert" className="mb-4 text-danger">
                    {errors.map((error, i) => <li key={i} className="wrap-anywhere">{error}</li>)}
                </ul>
            )}
        </>
    )
}
