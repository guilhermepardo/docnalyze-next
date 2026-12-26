/**
 * Tells the page on screen that someone else (or the user, in another tab) added, changed or deleted a
 * comment. components/user-channel.tsx reports the API's broadcasts here. Browser only.
 */

/** Broadcast by the API on `private-users.{id}` as `file.comment`. */
export type FileCommentChange = {
    file_id: string
    comment_id: string
    /** The comment it replies to; null for a main comment. */
    parent_id: string | null
}

/** Gets null after a reconnection: changes broadcast while the connection was down are lost. */
type Listener = (change: FileCommentChange | null) => void

const listeners = new Set<Listener>()

/** Returns a function that stops listening. */
export function onFileCommentChanged(listener: Listener) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
}

export function notifyFileCommentChanged(change: FileCommentChange | null) {
    listeners.forEach((listener) => listener(change))
}
