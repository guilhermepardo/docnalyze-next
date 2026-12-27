'use server'

import { refresh } from 'next/cache'
import { attempt, type Result } from '@/lib/action-result'
import { ApiError } from '@/lib/api'
import type { FileUser } from '@/lib/files'
import { getContacts, getFileShares, revokeFileShare, searchUsers, shareFile } from '@/lib/shares'

const TOO_MANY = { 429: 'Too many requests, try again in a minute.' }

/** Who the file is shared with, oldest share first. */
export async function listSharedUsers(fileId: string): Promise<Result<FileUser[]>> {
    return attempt(async () => (await getFileShares(fileId)).map(({ user }) => user))
}

export async function listContacts(): Promise<Result<FileUser[]>> {
    return attempt(getContacts)
}

export async function findUsers(search: string): Promise<Result<FileUser[]>> {
    return attempt(() => searchUsers(search), TOO_MANY)
}

export async function share(fileId: string, email: string): Promise<Result<void>> {
    // 409: already shared (e.g. from another tab), which is the state asked for.
    return change(() => shareFile(fileId, email), 409)
}

export async function removeShare(fileId: string, userId: string): Promise<Result<void>> {
    // 404: no share left (e.g. removed from another tab), which is the state asked for.
    return change(() => revokeFileShare(fileId, userId), 404)
}

async function change(run: () => Promise<void>, alreadyDoneStatus: number): Promise<Result<void>> {
    const result = await attempt(async () => {
        try {
            await run()
        } catch (e) {
            if (!(e instanceof ApiError && e.status === alreadyDoneStatus)) throw e
        }
    }, TOO_MANY)
    // The page behind the panel may show the file's latest activity.
    if (result.ok) refresh()
    return result
}
