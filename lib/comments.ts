import 'server-only'
import { api } from './api'

export type AnnotationType = 'highlight' | 'underline' | 'strikethrough' | 'text_box'

/** In pixels at 100% zoom, from the top left of the page as shown. Text marks have about one per word. */
export type AnnotationBounds = { x: number, y: number, width: number, height: number }

export type AnnotationStyle = {
    color?: string
    opacity?: number
    rotation?: number
    font_size?: number
    font_family?: string
    font_color?: string
    fill_color?: string
    border_color?: string
    border_width?: number
    text_align?: string
}

/** Where an annotation is and what it looks like. */
export type AnnotationPlacement = {
    /** Starts at 0. */
    page_index: number
    bounds: AnnotationBounds[]
    /** The marked text, or the text box's content: the subject of its comment. */
    text: string
    style: AnnotationStyle
}

export type CapturedAnnotation = AnnotationPlacement & {
    /** The ID the PDF viewer knows the annotation by. */
    viewer_id: string
    type: AnnotationType
}

export type FileAnnotation = CapturedAnnotation & { id: string }

/** A reply's annotation, listed with the comment so that it is in the document before the replies are loaded. */
export type ReplyAnnotation = {
    reply_id: string
    can_edit: boolean
    can_delete: boolean
    annotation: FileAnnotation
}

export type FileComment = {
    id: string
    file_id: string
    /** The comment it replies to; null for a main comment. */
    parent_id: string | null
    author: { id: string, first_name: string, last_name: string }
    body: string
    /** ISO 8601. */
    created_at: string
    edited_at: string | null
    /** Only the author changes a comment. */
    can_edit: boolean
    can_delete: boolean
    /** The part of the file it is about; null when it has no mark in the document. */
    annotation: FileAnnotation | null
    reply_count: number
    reply_annotations: ReplyAnnotation[]
}

export type NewComment = { body: string, annotation?: CapturedAnnotation, parent_id?: string }

/**
 * The file's main comments, with every annotation but no replies, or the replies to `parentId`. Last
 * written or edited first, for anyone who can open the file.
 */
export async function getComments(fileId: string, parentId?: string): Promise<FileComment[]> {
    return (await api.get<{ comments: FileComment[] }>(commentsPath(fileId), { parent_id: parentId })).comments
}

// `socketId` is the WebSocket connection of the tab making the change, which the API then leaves out
// when it broadcasts it.

export async function createComment(fileId: string, comment: NewComment, socketId?: string): Promise<FileComment> {
    return (await api.post<{ comment: FileComment }>(commentsPath(fileId), comment, undefined, socketHeader(socketId))).comment
}

/** Changes what one of the user's comments or replies says. Its annotation stays as it was made. */
export async function updateComment(fileId: string, commentId: string, body: string, socketId?: string): Promise<FileComment> {
    const path = `${commentsPath(fileId)}/${encodeURIComponent(commentId)}`
    return (await api.patch<{ comment: FileComment }>(path, { body }, undefined, socketHeader(socketId))).comment
}

/** Deletes a comment with its annotation and everyone's replies, or a single reply. */
export async function deleteComment(fileId: string, commentId: string, socketId?: string): Promise<void> {
    await api.delete(`${commentsPath(fileId)}/${encodeURIComponent(commentId)}`, undefined, socketHeader(socketId))
}

function commentsPath(fileId: string): string {
    return `/files/${encodeURIComponent(fileId)}/comments`
}

function socketHeader(socketId?: string): Record<string, string> | undefined {
    return socketId ? { 'X-Socket-ID': socketId } : undefined
}
