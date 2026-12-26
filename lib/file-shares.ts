/**
 * Tells the page on screen that someone shared a file with the user, or removed their access.
 * components/user-channel.tsx reports the API's broadcasts here. Browser only.
 */

/** Broadcast by the API on `private-users.{id}` as `file.share`. */
type FileShareChange = { file_id: string }

type Listener = (change: FileShareChange) => void

const listeners = new Set<Listener>()

/** Returns a function that stops listening. */
export function onFileShareChanged(listener: Listener) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
}

export function notifyFileShareChanged(change: FileShareChange) {
    listeners.forEach((listener) => listener(change))
}
