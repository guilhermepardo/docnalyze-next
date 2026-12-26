import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { api, ApiError } from './api'
import type { FileUser } from './files'

/**
 * Users the signed-in user knows: everyone they shared a file with or received one from, kept
 * after unsharing. Most recent interaction first.
 */
export async function getContacts(): Promise<FileUser[]> {
    return (await api.get<{ users: FileUser[] }>('/users/contacts')).users
}

/**
 * Contacts whose name or email contains `search` (2 characters at least), plus anyone else whose
 * email is exactly that. 10 at most, never the signed-in user.
 */
export async function searchUsers(search: string): Promise<FileUser[]> {
    return (await api.get<{ users: FileUser[] }>('/users', { search })).users
}

/** Who one of the user's own files is shared with. */
export async function getFileShares(fileId: string): Promise<{ user: FileUser }[]> {
    return (await api.get<{ shares: { user: FileUser }[] }>(sharesPath(fileId))).shares
}

/** Lets the user registered under `email` open the file. Fails with 409 when they already can. */
export async function shareFile(fileId: string, email: string): Promise<void> {
    await api.post(sharesPath(fileId), { email })
}

/** Fails with 404 when the file is not shared with the user. */
export async function revokeFileShare(fileId: string, userId: string): Promise<void> {
    await api.delete(`${sharesPath(fileId)}/${encodeURIComponent(userId)}`)
}

function sharesPath(fileId: string): string {
    return `/files/${encodeURIComponent(fileId)}/shares`
}

/**
 * Whether the signed-in user owns the file, and so can share it. The API cannot look a file up by its
 * ID, but only answers its owner about its shares. False when it cannot tell.
 */
export async function isOwnFile(fileId: string): Promise<boolean> {
    try {
        await getFileShares(fileId)
        return true
    } catch (e) {
        unstable_rethrow(e) // Next.js's own errors, such as the redirect of an expired session.
        if (!(e instanceof ApiError && e.status === 404)) console.error('Could not check who owns the file.', e)
        return false
    }
}
