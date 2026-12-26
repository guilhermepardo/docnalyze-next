import 'server-only'
import { api } from './api'

export type FileUser = {
    id: string
    first_name: string
    last_name: string
    email: string
}

/** The latest thing that happened to a recent file, as far as the signed-in user is concerned. */
export type FileActivity = {
    type: 'opened' | 'shared' | 'unshared'
    /** ISO 8601. */
    at: string
    /** Who acted: the signed-in user or, for a file shared with them, its owner. */
    user: FileUser
    /** Who gained or lost access; null when the file was opened. */
    shared_with: FileUser | null
}

export type RecentFile = {
    id: string
    public_id: string
    original_filename: string
    format: string | null
    owner: FileUser
    /** Only on the user's own files (null for the root folder): its absence marks a file shared with them. */
    folder_id?: string | null
    /** ISO 8601. */
    last_accessed_at: string
    last_activity: FileActivity | null
}

/**
 * Files the user recently opened, shared or was given access to, latest first (20 at most).
 * Without `ownership`, both the user's own files and those shared with them.
 */
export async function getRecentFiles(ownership?: 'own' | 'shared'): Promise<RecentFile[]> {
    const { files } = await api.get<{ files: RecentFile[] }>('/files/recent', { ownership })
    return files
}
