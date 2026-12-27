'use server'

import { attempt, type Result } from '@/lib/action-result'
import { ApiError } from '@/lib/api'
import { moveFile } from '@/lib/files'
import { createFolder, deleteFolder, type FolderItem, getFolderItems, renameFolder } from '@/lib/folders'
import { fullName } from '@/lib/user-names'
import { type DocumentRow, ROOT_ID, type Tree } from './rows'

const TOO_MANY = { 429: 'Too many requests, try again in a minute.' }

/**
 * What is inside a folder (the root folder when null), and inside every folder below it that is open.
 * Reading from the top down gives the open folders' current paths, even when one was just renamed or moved.
 */
export async function loadTree(folder: { id: string, path: string } | null, openIds: string[]): Promise<Result<Tree>> {
    const open = new Set(openIds)

    async function load(id: string, path?: string): Promise<Tree> {
        const items = await getFolderItems(path)
        if (!items) throw new ApiError(404, { message: 'This folder no longer exists.' })

        const subtrees = await Promise.all(items.map((item) =>
            item.type === 'folder' && open.has(item.id) ? load(item.id, item.path) : {}))
        return Object.assign({ [id]: items.map(toRow) }, ...subtrees)
    }

    return attempt(() => load(folder?.id ?? ROOT_ID, folder?.path))
}

export async function addFolder(path: string): Promise<Result<void>> {
    return attempt(() => createFolder(path), TOO_MANY)
}

/** Renames a folder or, with a path in another folder, moves it there. */
export async function changeFolderPath(path: string, newPath: string): Promise<Result<void>> {
    return attempt(() => renameFolder(path, newPath), TOO_MANY)
}

export async function removeFolder(path: string): Promise<Result<void>> {
    return attempt(() => deleteFolder(path), TOO_MANY)
}

/** Into the user's root folder when `folder` is null. */
export async function moveFileTo(fileId: string, folder: string | null): Promise<Result<void>> {
    return attempt(() => moveFile(fileId, folder), TOO_MANY)
}

function toRow(item: FolderItem): DocumentRow {
    const row = {
        id: item.id,
        name: item.name,
        createdAt: item.created_at,
        activity: item.last_interaction && { at: item.last_interaction.at, text: describeInteraction(item) },
    }
    return item.type === 'folder'
        ? { ...row, kind: 'folder', path: item.path }
        : { ...row, kind: 'file', uploadId: item.upload_id }
}

function describeInteraction({ id, last_interaction }: FolderItem): string {
    const { type, user, item } = last_interaction!
    const name = fullName(user)
    if (type === 'file_commented') return item.id === id ? `${name} commented` : `${name} commented on ${item.name}`

    const opened = type === 'file_accessed'
    if (item.id === id) return `${opened ? 'Opened' : 'Moved'} by ${name}`
    return opened ? `${name} opened ${item.name}` : `${name} moved ${item.name} in`
}
