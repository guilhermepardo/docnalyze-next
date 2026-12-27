import 'server-only'
import { api } from './api'
import type { FileUser } from './files'

export type FolderOption = {
    /** Relative to the user's root folder, e.g. "invoices/2026". */
    path: string
    name: string
}

/** The latest thing that happened to a file or folder; for a folder, usually to something inside it. */
export type LastInteraction = {
    /** The `_moved` types are about an item moved into a folder. */
    type: 'file_accessed' | 'file_commented' | 'file_moved' | 'folder_moved'
    /** ISO 8601. */
    at: string
    user: Omit<FileUser, 'email'>
    item: { id: string, name: string }
}

export type FolderItem = {
    id: string
    name: string
    /** ISO 8601. */
    created_at: string
    /** Null when nobody has interacted with it yet. */
    last_interaction: LastInteraction | null
} & (
    | { type: 'folder', path: string }
    /** `upload_id`: the `public_id` its upload was signed with. */
    | { type: 'file', upload_id: string }
)

/** The direct subfolders of a folder, sorted by name; of the user's root folder without a path. */
export async function getSubfolders(path = ''): Promise<FolderOption[]> {
    // type=folder: the API leaves the files out.
    const { items } = await api.get<{ items: FolderOption[] }>(folderUrl(path), { type: 'folder' })
    return items.map(({ path, name }) => ({ path, name }))
}

/**
 * What is directly inside a folder, or the user's root folder without a path: folders, then files,
 * each sorted by name. Null when the folder does not exist.
 */
export async function getFolderItems(path = ''): Promise<FolderItem[] | null> {
    const { folder, items } = await api.get<{ folder: object | null, items: FolderItem[] }>(folderUrl(path))
    return path && !folder ? null : items
}

/** Creates a folder, and any missing folder above it. Fails with 409 when it already exists. */
export async function createFolder(path: string): Promise<void> {
    await api.post('/folders', { path })
}

/** Renames or moves a folder with everything inside it. Fails with 409 when `newPath` already exists. */
export async function renameFolder(path: string, newPath: string): Promise<void> {
    await api.patch(folderUrl(path), { new_path: newPath })
}

/** Fails with 409 when the folder is not empty. */
export async function deleteFolder(path: string): Promise<void> {
    await api.delete(folderUrl(path))
}

function folderUrl(path: string): string {
    return ['/folders', ...path.split('/').filter(Boolean).map(encodeURIComponent)].join('/')
}
