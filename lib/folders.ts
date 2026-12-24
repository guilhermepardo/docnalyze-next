import 'server-only'
import { api } from './api'

export type FolderOption = {
    /** Relative to the user's root folder, e.g. "invoices/2026". */
    path: string
    name: string
}

/** The direct subfolders of a folder, sorted by name; of the user's root folder without a path. */
export async function getSubfolders(path = ''): Promise<FolderOption[]> {
    const url = ['/folders', ...path.split('/').filter(Boolean).map(encodeURIComponent)].join('/')
    // type=folder: the API leaves the files out.
    const { items } = await api.get<{ items: FolderOption[] }>(url, { type: 'folder' })
    return items.map(({ path, name }) => ({ path, name }))
}
