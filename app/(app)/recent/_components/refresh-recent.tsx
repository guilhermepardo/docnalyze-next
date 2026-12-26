'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { onFileShareChanged } from '@/lib/file-shares'

/** Reloads the list in place when a file is shared with the user, or stops being. */
export default function RefreshRecent() {
    const router = useRouter()
    const wasHidden = useRef(false)

    useEffect(() => {
        // Next.js hides visited pages rather than unmounting them, and going back shows the old list.
        // The user may have opened files since, and share changes are not listened to while hidden.
        if (wasHidden.current) router.refresh()

        const stopListening = onFileShareChanged(() => router.refresh())
        return () => {
            stopListening()
            wasHidden.current = true
        }
    }, [router])

    return null
}
