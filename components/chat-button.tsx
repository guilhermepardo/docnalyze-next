'use client'

import { usePathname } from 'next/navigation'
import { CHAT_ICON } from '@/components/ui/chat-icon'
import { toggleChat, useChatView } from '@/lib/chat-view'

/** Opens and closes the chat over the current page. Left out on the chat's own page. */
export default function ChatButton() {
    const { isOpen } = useChatView()
    const pathname = usePathname()
    if (pathname === '/chat' || pathname.startsWith('/chat/')) return null

    return (
        <button
            type="button"
            title="DocnAI"
            aria-label="DocnAI"
            aria-expanded={isOpen}
            onClick={toggleChat}
            className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-nav-foreground transition-colors duration-150 hover:bg-nav-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nav-foreground ${isOpen ? 'bg-nav-hover' : ''}`}
        >
            <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={CHAT_ICON} />
            </svg>
        </button>
    )
}
