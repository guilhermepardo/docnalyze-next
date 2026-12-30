import { unstable_rethrow } from 'next/navigation'
import { Suspense } from 'react'
import Skeleton from '@/components/ui/skeleton'
import { ApiError } from '@/lib/api'
import { getConversation } from '@/lib/conversations'
import { verifySession } from '@/lib/dal'
import ChatPageHeader from '../_components/chat-page-header'
import { ConversationSkeleton } from '../_components/chat-skeletons'
import ConversationView from '../_components/conversation-view'

export default function Conversation({ params }: PageProps<'/chat/[conversationId]'>) {
    return (
        <Suspense fallback={<OpenedConversationSkeleton />}>
            <OpenedConversation params={params} />
        </Suspense>
    )
}

async function OpenedConversation({ params }: Pick<PageProps<'/chat/[conversationId]'>, 'params'>) {
    await verifySession()
    const { conversationId } = await params

    let opened: Awaited<ReturnType<typeof getConversation>>
    try {
        opened = await getConversation(conversationId)
    } catch (e) {
        unstable_rethrow(e) // Next.js's own errors, such as the redirect of an expired session.
        if (e instanceof ApiError && e.status === 404) return <p role="alert">This conversation does not exist.</p>
        console.error('Could not load the conversation.', e)
        const reason = e instanceof ApiError ? e.message : 'The server could not be reached.'
        return <p role="alert" className="text-danger">Could not load this conversation: {reason}</p>
    }

    const { conversation, messages } = opened
    return (
        <>
            <ChatPageHeader title={conversation.title} conversationId={conversation.id} />
            <ConversationView key={conversation.id} conversationId={conversation.id} messages={messages} />
        </>
    )
}

function OpenedConversationSkeleton() {
    return (
        <>
            <div aria-hidden="true" className="mb-4 flex h-8 shrink-0 items-center justify-between gap-4">
                <Skeleton className="h-6 w-72 max-w-full" />
                <Skeleton className="h-8 w-24 shrink-0 max-md:w-16" />
            </div>
            <ConversationSkeleton />
        </>
    )
}
