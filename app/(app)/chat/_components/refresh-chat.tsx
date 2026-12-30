'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

/** Reloads the chat's page when it is shown again: messages may have been sent from the floating chat or the side panel since. */
export default function RefreshChat() {
    const router = useRouter()
    const wasHidden = useRef(false)

    useEffect(() => {
        // Next.js hides visited pages rather than unmounting them, and going back shows them as they were.
        if (wasHidden.current) router.refresh()
        return () => { wasHidden.current = true }
    }, [router])

    return null
}
