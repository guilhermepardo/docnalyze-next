'use client'

import { createContext, Suspense, use, useContext, useEffect, useEffectEvent, useState } from 'react'
import { disconnectEcho, getEcho } from '@/lib/echo'

/** The signed-in user's private channel (`users.{id}`, `private-users.{id}` on the wire), or null when signed out. */
const UserChannelContext = createContext<string | null>(null)

/**
 * Keeps the WebSocket connection in step with the session: while a user is signed in, their private
 * channel is subscribed; on sign-out (or another user signing in) it is left and the connection closed.
 *
 * `userId` is a promise from the root layout, so reading the session cookie does not block the page:
 * it resolves in its own Suspense boundary, and a new one arrives whenever a server action changes the session.
 */
export default function RealtimeProvider({
    userId,
    children,
}: {
    userId: Promise<string | null>
    children: React.ReactNode
}) {
    const [id, setId] = useState<string | null>(null)
    const channel = id ? `users.${id}` : null

    useEffect(() => {
        if (!channel) return
        const echo = getEcho()
        if (!echo) return
        echo.private(channel)
        return () => {
            echo.leave(channel)
            disconnectEcho()
        }
    }, [channel])

    return (
        <UserChannelContext value={channel}>
            {children}
            <Suspense fallback={null}>
                <SessionUser userId={userId} onChange={setId} />
            </Suspense>
        </UserChannelContext>
    )
}

function SessionUser({ userId, onChange }: { userId: Promise<string | null>; onChange: (id: string | null) => void }) {
    const id = use(userId)
    useEffect(() => onChange(id), [id, onChange])
    return null
}

/**
 * Runs `handler` for each `event` broadcast on the signed-in user's private channel, while the calling
 * component is mounted. Events named with `broadcastAs()` on the API need a leading dot (e.g. `.file.upload`).
 * The handler always sees the latest props and state; it does not need to be memoized.
 */
export function useUserEvent<T>(event: string, handler: (payload: T) => void) {
    const channel = useContext(UserChannelContext)
    const onEvent = useEffectEvent(handler)

    useEffect(() => {
        if (!channel) return
        const subscription = getEcho()?.private(channel)
        if (!subscription) return
        const listener = (payload: T) => onEvent(payload)
        subscription.listen(event, listener)
        // Stops only this listener: other components may still listen on the same channel.
        return () => {
            subscription.stopListening(event, listener)
        }
    }, [channel, event])
}
