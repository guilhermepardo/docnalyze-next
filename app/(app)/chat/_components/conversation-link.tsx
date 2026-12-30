'use client'

import Link from 'next/link'
import { useSelectedLayoutSegment } from 'next/navigation'

export default function ConversationLink({ id, title }: { id: string, title: string }) {
    const current = useSelectedLayoutSegment() === id

    return (
        <Link
            href={`/chat/${id}`}
            title={title}
            aria-current={current ? 'page' : undefined}
            className={`block truncate rounded-md px-3 py-1.5 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${current ? 'bg-background-mute font-semibold text-heading' : 'hover:bg-sidebar-hover hover:text-sidebar-hover-foreground'}`}
        >
            {title}
        </Link>
    )
}
