import Link from 'next/link'
import { Suspense } from 'react'
import { ConversationListSkeleton } from './_components/chat-skeletons'
import ConversationList from './_components/conversation-list'
import RefreshChat from './_components/refresh-chat'

export default function ChatLayout({ children }: { children: React.ReactNode }) {
    return (
        // Only the list and the messages scroll. On very short screens the page does too.
        <main className="flex h-full min-h-96 gap-6 py-4 max-md:flex-col max-md:gap-3">
            <aside className="flex w-60 shrink-0 flex-col gap-3 border-r border-border pr-4 max-md:max-h-36 max-md:w-full max-md:border-r-0 max-md:border-b max-md:pr-0 max-md:pb-3">
                <Link
                    href="/chat"
                    className="shrink-0 rounded-md border border-field-border px-3 py-1.5 text-center text-sm font-semibold transition-colors duration-150 hover:bg-background-mute focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-ring"
                >
                    New chat
                </Link>
                <nav aria-label="Conversations" className="min-h-0 overflow-y-auto">
                    <Suspense fallback={<ConversationListSkeleton />}>
                        <ConversationList />
                    </Suspense>
                </nav>
            </aside>
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                {children}
            </div>
            <RefreshChat />
        </main>
    )
}
