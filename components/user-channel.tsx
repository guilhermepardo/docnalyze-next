'use client'

import { useEffect } from 'react'
import { resetChat } from '@/lib/chat-view'
import { disconnectEcho, getEcho } from '@/lib/echo'
import { notifyFileCommentChanged } from '@/lib/file-comments'
import { notifyFileShareChanged } from '@/lib/file-shares'
import { notifyNotificationsChanged } from '@/lib/notification-changes'
import { applyUploadResult, markProcessingStalled, resetUploads } from '@/lib/uploads'

/**
 * Keeps the user's private channel subscribed while mounted. Feeds upload results to lib/uploads.ts,
 * changes to the files shared with the user to lib/file-shares.ts, to their comments to lib/file-comments.ts,
 * and to the user's notifications to lib/notification-changes.ts.
 */
export default function UserChannel({ userId }: { userId: string }) {
    useEffect(() => {
        const echo = getEcho()

        echo
            ?.private(`users.${userId}`)
            .listen('.file.upload', applyUploadResult)
            .listen('.file.share', notifyFileShareChanged)
            .listen('.file.comment', notifyFileCommentChanged)
            .listen('.notification', notifyNotificationsChanged)
            .error((error: unknown) => console.error('Could not subscribe to the private channel.', error))

        let wasConnected = false
        const stopWatching = echo?.connector.onConnectionChange((status) => {
            if (status !== 'connected') return
            if (wasConnected) {
                markProcessingStalled()
                notifyFileCommentChanged(null)
                notifyNotificationsChanged()
            }
            wasConnected = true
        })

        return () => {
            stopWatching?.()
            disconnectEcho()
            resetUploads()
            resetChat()
        }
    }, [userId])

    return null
}
