'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { startChatOnPage } from '../actions'
import MessageForm from './message-form'

/** The conversation is only created with its first message, which then opens it. */
export default function NewChat() {
    const router = useRouter()
    const isShown = useRef(false)

    useEffect(() => {
        isShown.current = true
        return () => { isShown.current = false }
    }, [])

    async function start(body: string) {
        const result = await startChatOnPage(body)
        // Not when the user went to another page meanwhile: the conversation is in the list.
        if (result.ok && isShown.current) router.push(`/chat/${result.data.conversation.id}`)
        return result
    }

    return (
        <>
            <p className="min-h-0 flex-1">Write a message to start a conversation.</p>
            <MessageForm conversationId={null} onSend={start} />
        </>
    )
}
