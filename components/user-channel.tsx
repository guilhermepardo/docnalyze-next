'use client'

import { useEffect } from 'react'
import { disconnectEcho, getEcho } from '@/lib/echo'

/** Keeps the user's private channel subscribed while mounted. */
export default function UserChannel({ userId }: { userId: string }) {
    useEffect(() => {
        getEcho()
            ?.private(`users.${userId}`)
            .error((error: unknown) => console.error('Could not subscribe to the private channel.', error))

        return disconnectEcho
    }, [userId])

    return null
}
