'use server'

import { refresh } from 'next/cache'
import { attempt, type Result } from '@/lib/action-result'
import { getConversation, getConversations, sendMessage, startConversation, type ChatMessage, type Conversation, type StartedConversation } from '@/lib/conversations'

const TOO_MANY = { 429: 'Too many messages, try again in a minute.' }
const NOT_FOUND = { 404: 'This conversation no longer exists.' }

export async function listChats(): Promise<Result<Conversation[]>> {
    return attempt(getConversations)
}

/** Oldest first. */
export async function listMessages(conversationId: string): Promise<Result<ChatMessage[]>> {
    return attempt(async () => (await getConversation(conversationId)).messages, NOT_FOUND)
}

export async function startChat(body: string): Promise<Result<StartedConversation>> {
    return attempt(() => startConversation(body), TOO_MANY)
}

export async function addMessage(conversationId: string, body: string): Promise<Result<ChatMessage>> {
    return attempt(() => sendMessage(conversationId, body), { ...TOO_MANY, ...NOT_FOUND })
}

// The same from the chat's own page, which the server renders: it comes back with the result, with the new message
// and the list in its new order. The other views add the message themselves, and leave the page behind them alone.

export async function startChatOnPage(body: string): Promise<Result<StartedConversation>> {
    return refreshed(await startChat(body))
}

export async function addMessageOnPage(conversationId: string, body: string): Promise<Result<ChatMessage>> {
    return refreshed(await addMessage(conversationId, body))
}

function refreshed<T>(result: Result<T>): Result<T> {
    if (result.ok) refresh()
    return result
}
