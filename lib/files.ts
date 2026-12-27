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
    type: 'opened' | 'commented' | 'shared' | 'unshared'
    /** ISO 8601. */
    at: string
    /**
     * Who acted: the signed-in user, the file's owner, or anyone else with access who commented. Only the owner
     * is told who else opened the file, and the emails of those it is shared with.
     */
    user: Omit<FileUser, 'email'> & { email?: string }
    /** Who gained or lost access; null when the file was opened or commented on. */
    shared_with: FileUser | null
}

export type RecentFile = {
    id: string
    original_filename: string
    owner: FileUser
    /** Only on the user's own files (null for the root folder): its absence marks a file shared with them. */
    folder_id?: string | null
    /** ISO 8601. */
    last_accessed_at: string
    last_activity: FileActivity | null
}

/**
 * Files the user recently opened, shared or was given access to, that anyone commented on, or that are the
 * user's own and someone else opened; latest first (20 at most).
 * Without `ownership`, both the user's own files and those shared with them.
 */
export async function getRecentFiles(ownership?: 'own' | 'shared'): Promise<RecentFile[]> {
    const { files } = await api.get<{ files: RecentFile[] }>('/files/recent', { ownership })
    return files
}

/** Moves one of the user's files into an existing folder; into their root folder when `folder` is null. */
export async function moveFile(fileId: string, folder: string | null): Promise<void> {
    await api.patch(`/files/${encodeURIComponent(fileId)}`, { folder })
}
