import 'server-only'
import { api } from './api'

export type Conversation = {
    id: string
    /** The beginning of its first message, on one line. */
    title: string
    /** ISO 8601. */
    created_at: string
    last_message_at: string
}

export type ChatMessage = {
    id: string
    conversation_id: string
    body: string
    /** ISO 8601. */
    created_at: string
}

/** The user's own conversations, last written in first. */
export async function getConversations(): Promise<Conversation[]> {
    return (await api.get<{ conversations: Conversation[] }>('/conversations')).conversations
}

/** A conversation with all its messages, oldest first. Fails with 404 when it is not one of the user's. */
export async function getConversation(id: string): Promise<{ conversation: Conversation, messages: ChatMessage[] }> {
    return api.get(`/conversations/${encodeURIComponent(id)}`)
}

export type StartedConversation = { conversation: Conversation, message: ChatMessage }

/** Creates a conversation with its first message. */
export async function startConversation(body: string): Promise<StartedConversation> {
    return api.post('/conversations', { body })
}

export async function sendMessage(conversationId: string, body: string): Promise<ChatMessage> {
    return (await api.post<{ message: ChatMessage }>(`/conversations/${encodeURIComponent(conversationId)}/messages`, { body })).message
}
