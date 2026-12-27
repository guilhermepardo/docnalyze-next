'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { onFileCommentChanged } from '@/lib/file-comments'
import { onFileShareChanged } from '@/lib/file-shares'

/** Reloads the list in place when a file is shared with the user, or stops being, or someone comments on a file. */
export default function RefreshRecent() {
    const router = useRouter()
    const wasHidden = useRef(false)

    useEffect(() => {
        // Next.js hides visited pages rather than unmounting them, and going back shows the old list.
        // The user may have opened files since, and these changes are not listened to while hidden.
        if (wasHidden.current) router.refresh()

        const stopListeningToShares = onFileShareChanged(() => router.refresh())
        const stopListeningToComments = onFileCommentChanged(() => router.refresh())
        return () => {
            stopListeningToShares()
            stopListeningToComments()
            wasHidden.current = true
        }
    }, [router])

    return null
}
