/**
 * Tells the page on screen that someone shared a file with the user, or removed their access.
 * components/user-channel.tsx reports the API's broadcasts here. Browser only.
 */

const listeners = new Set<() => void>()

/** Returns a function that stops listening. */
export function onFileShareChanged(listener: () => void) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
}

export function notifyFileShareChanged() {
    listeners.forEach((listener) => listener())
}
