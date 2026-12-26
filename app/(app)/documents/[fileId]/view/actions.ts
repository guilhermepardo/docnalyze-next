'use server'

import { attempt, type Result } from '@/lib/action-result'
import {
    createComment, deleteComment, getComments, updateComment,
    type FileComment, type NewComment,
} from '@/lib/comments'

const TOO_MANY = { 429: 'Too many requests, try again in a minute.' }

/** The file's main comments, or the replies to `parentId`. */
export async function listComments(fileId: string, parentId?: string): Promise<Result<FileComment[]>> {
    return attempt(() => getComments(fileId, parentId), {
        404: parentId
            ? 'The comment or the file no longer exists, or is no longer shared with you.'
            : 'This file no longer exists or is no longer shared with you.',
    })
}

export async function addComment(fileId: string, comment: NewComment, socketId?: string): Promise<Result<FileComment>> {
    return attempt(() => createComment(fileId, comment, socketId), TOO_MANY)
}

export async function changeComment(fileId: string, commentId: string, body: string, socketId?: string): Promise<Result<FileComment>> {
    return attempt(() => updateComment(fileId, commentId, body, socketId), TOO_MANY)
}

export async function removeComment(fileId: string, commentId: string, socketId?: string): Promise<Result<void>> {
    return attempt(() => deleteComment(fileId, commentId, socketId), TOO_MANY)
}
