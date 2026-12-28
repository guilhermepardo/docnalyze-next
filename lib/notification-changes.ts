/**
 * Tells the navbar's bell that the user was given a notification, or that some were removed.
 * components/user-channel.tsx reports the API's broadcasts here, and reconnections: changes broadcast while the
 * connection was down are lost. Browser only.
 */

type Listener = () => void

const listeners = new Set<Listener>()

/** Returns a function that stops listening. */
export function onNotificationsChanged(listener: Listener) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
}

export function notifyNotificationsChanged() {
    listeners.forEach((listener) => listener())
}
