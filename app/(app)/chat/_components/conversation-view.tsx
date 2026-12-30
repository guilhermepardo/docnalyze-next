'use client'

import type { ChatMessage } from '@/lib/conversations'
import { addMessageOnPage } from '../actions'
import MessageForm from './message-form'
import MessageList from './message-list'

/** `messages` come from the server again after each one is sent. */
export default function ConversationView({ conversationId, messages }: { conversationId: string, messages: ChatMessage[] }) {
    return (
        <>
            <MessageList messages={messages} />
            <MessageForm conversationId={conversationId} onSend={(body) => addMessageOnPage(conversationId, body)} />
        </>
    )
}
