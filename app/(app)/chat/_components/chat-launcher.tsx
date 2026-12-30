import { CHAT_ICON } from '@/components/ui/chat-icon'
import { toggleChat } from '@/lib/chat-view'

/**
 * Opens the chat over the current page. A tab on the right edge of the window, as wide as the page's side padding, so
 * that it covers nothing. On phones, where the padding is narrower, it is low enough to miss most content.
 */
export default function ChatLauncher() {
    return (
        <button
            type="button"
            title="Open DocnAI"
            aria-label="Open DocnAI"
            onClick={toggleChat}
            className="fixed top-1/2 right-0 z-5 inline-flex h-12 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-l-lg bg-primary text-primary-foreground shadow-lg transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-ring max-md:top-auto max-md:bottom-24 max-md:translate-y-0"
        >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round">
                <path d={CHAT_ICON} />
            </svg>
        </button>
    )
}
