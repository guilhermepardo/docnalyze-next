'use client'

import { useEffect } from 'react'
import { disconnectEcho, getEcho } from '@/lib/echo'
import { applyUploadResult, markProcessingStalled, resetUploads } from '@/lib/uploads'

/** Keeps the user's private channel subscribed while mounted, and feeds upload results to lib/uploads.ts. */
export default function UserChannel({ userId }: { userId: string }) {
    useEffect(() => {
        const echo = getEcho()

        echo
            ?.private(`users.${userId}`)
            .listen('.file.upload', applyUploadResult)
            .error((error: unknown) => console.error('Could not subscribe to the private channel.', error))

        let wasConnected = false
        const stopWatching = echo?.connector.onConnectionChange((status) => {
            if (status !== 'connected') return
            if (wasConnected) markProcessingStalled()
            wasConnected = true
        })

        return () => {
            stopWatching?.()
            disconnectEcho()
            resetUploads()
        }
    }, [userId])

    return null
}
