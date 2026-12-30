'use client'

import { useEffect, useRef } from 'react'
import LocalDateTime from '@/components/ui/local-date-time'
import type { ChatMessage } from '@/lib/conversations'

export default function MessageList({ messages }: { messages: ChatMessage[] }) {
    const list = useRef<HTMLOListElement>(null)
    const lastId = messages.at(-1)?.id

    // To the newest message, when the conversation is opened and when one is added.
    useEffect(() => {
        list.current?.scrollTo({ top: list.current.scrollHeight })
    }, [lastId])

    return (
        // Focusable, to scroll with the keyboard.
        <ol ref={list} tabIndex={0} aria-label="Messages" className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
            {messages.map(({ id, body, created_at }) => (
                <li key={id} className="flex max-w-[80%] flex-col items-end self-end">
                    <p className="rounded-lg bg-background-mute px-4 py-2 wrap-anywhere whitespace-pre-wrap">{body}</p>
                    <span className="text-xs opacity-75"><LocalDateTime iso={created_at} /></span>
                </li>
            ))}
        </ol>
    )
}
