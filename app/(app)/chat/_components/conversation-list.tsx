import { unstable_rethrow } from 'next/navigation'
import { ApiError } from '@/lib/api'
import { getConversations, type Conversation } from '@/lib/conversations'
import { verifySession } from '@/lib/dal'
import ConversationLink from './conversation-link'

export default async function ConversationList() {
    await verifySession()

    let conversations: Conversation[]
    try {
        conversations = await getConversations()
    } catch (e) {
        unstable_rethrow(e) // Next.js's own errors, such as the redirect of an expired session.
        console.error('Could not load the conversations.', e)
        const reason = e instanceof ApiError ? e.message : 'The server could not be reached.'
        return <p role="alert" className="text-sm text-danger">Could not load your conversations: {reason}</p>
    }

    if (conversations.length === 0) return <p className="text-sm opacity-75">No conversations yet.</p>

    return (
        <ul className="flex flex-col gap-0.5">
            {conversations.map(({ id, title }) => <li key={id}><ConversationLink id={id} title={title} /></li>)}
        </ul>
    )
}
