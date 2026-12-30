'use client'

import { useRouter } from 'next/navigation'
import { changeChatView, type ChatView } from '@/lib/chat-view'
import IconButton from './icon-button'

const VIEWS: { view: ChatView, label: string, icon: string, className?: string }[] = [
    { view: 'page', label: 'Full page', icon: 'M4 5h16v14H4z' },
    { view: 'floating', label: 'Floating chat', icon: 'M4 5h16v14H4zM12 12h5v4h-5z' },
    // On phones it would look the same as the floating chat: both fill the screen.
    { view: 'panel', label: 'Side panel', icon: 'M4 5h16v14H4zM14 5v14', className: 'max-md:hidden' },
]

/** Moves the chat, with the conversation that is open, to another view. */
export default function ChatViewSwitch({ current, conversationId }: { current: ChatView, conversationId: string | null }) {
    const router = useRouter()

    function change(view: ChatView) {
        if (view === current) return
        const page = changeChatView(view, conversationId, current === 'page')
        if (page) router.push(page)
    }

    return (
        <div role="group" aria-label="Chat view" className="flex shrink-0">
            {VIEWS.map(({ view, label, icon, className }) => (
                <IconButton key={view} label={label} icon={icon} pressed={view === current} onClick={() => change(view)} className={className} />
            ))}
        </div>
    )
}
