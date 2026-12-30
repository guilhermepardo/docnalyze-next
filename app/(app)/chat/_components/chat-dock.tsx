'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import Button from '@/components/ui/button'
import type { Result } from '@/lib/action-result'
import { openConversation, rememberPage, toggleChat, useChatView } from '@/lib/chat-view'
import type { ChatMessage, Conversation } from '@/lib/conversations'
import { isFileViewPath } from '@/lib/file-links'
import { addMessage, listChats, listMessages, startChat } from '../actions'
import ChatLauncher from './chat-launcher'
import { ConversationListSkeleton, ConversationSkeleton } from './chat-skeletons'
import ChatResizer from './chat-resizer'
import ChatViewSwitch from './chat-view-switch'
import IconButton from './icon-button'
import MessageForm from './message-form'
import MessageList from './message-list'

const UNREACHABLE = { ok: false, message: 'The server could not be reached.' } as const

/** Under the share panel (z-10), which opens over it. On phones, both views fill the screen. */
const VIEW_CLASSES = {
    floating: 'fixed right-4 bottom-4 z-5 h-(--chat-height) max-h-[calc(100dvh-6rem)] w-(--chat-width) max-w-[60vw] rounded-lg border shadow-xl max-md:inset-0 max-md:h-auto max-md:max-h-none max-md:w-auto max-md:max-w-none max-md:rounded-none max-md:border-0',
    // Beside the page, or over it when there is no room for both.
    panel: 'relative min-h-0 w-(--chat-width) max-w-[60vw] shrink-0 border-l max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-5 max-lg:shadow-xl max-md:left-0 max-md:w-auto max-md:max-w-none max-md:border-l-0',
}

/** In pixels, until the user changes it. */
const DEFAULT_WIDTHS = { floating: 384, panel: 360 }
const DEFAULT_HEIGHT = 576

/** Added to the panel in the file viewer's page: same place and size, but over the page, which keeps its width. */
const PANEL_OVER_PAGE = 'lg:absolute lg:inset-y-0 lg:right-0 lg:z-5'

/** The chat over the other pages, in a floating window or a side panel, or the button that opens it. Reads the URL, so it must render inside <Suspense>. */
export default function ChatDock() {
    const { view, isOpen, conversationId, width: chosenWidth, height: chosenHeight } = useChatView()
    const [showsList, setShowsList] = useState(false)
    /** Counts the times one was picked here, to start over with each. */
    const [openings, setOpenings] = useState(0)
    const pathname = usePathname()
    const query = useSearchParams().toString()
    const isOnChatPage = pathname === '/chat' || pathname.startsWith('/chat/')

    useEffect(() => {
        if (!isOnChatPage) rememberPage(query ? `${pathname}?${query}` : pathname)
    }, [isOnChatPage, pathname, query])

    if (isOnChatPage) return null
    if (!isOpen || view === 'page') return <ChatLauncher />

    const width = chosenWidth ?? DEFAULT_WIDTHS[view]
    const height = chosenHeight ?? DEFAULT_HEIGHT
    const isOverPage = view === 'panel' && isFileViewPath(pathname)

    function open(id: string | null) {
        openConversation(id)
        setShowsList(false)
        setOpenings(openings + 1)
    }

    return (
        <section
            aria-label="DocnAI"
            style={{ '--chat-width': `${width}px`, '--chat-height': `${height}px` } as CSSProperties}
            onKeyDown={(e) => e.stopPropagation()} // The PDF viewer listens to the whole window for its shortcuts.
            className={`flex flex-col border-border bg-background ${VIEW_CLASSES[view]} ${isOverPage ? PANEL_OVER_PAGE : ''}`}
        >
            <ChatResizer dimension="width" size={width} />
            {view === 'floating' && <ChatResizer dimension="height" size={height} />}
            <header className="flex items-center gap-1 border-b border-border py-2 pr-2 pl-4">
                <h2 className="mr-auto truncate font-semibold text-heading">DocnAI</h2>
                <IconButton label="New chat" icon="M12 5v14M5 12h14" onClick={() => open(null)} />
                <IconButton label="Conversations" icon="M4 6h16M4 12h16M4 18h10" pressed={showsList} onClick={() => setShowsList(!showsList)} />
                <ChatViewSwitch current={view} conversationId={conversationId} />
                <IconButton label="Close" icon="M6 6l12 12M18 6L6 18" onClick={toggleChat} />
            </header>
            <div className="flex min-h-0 flex-1 flex-col p-4">
                {showsList
                    ? <DockConversations currentId={conversationId} onOpen={open} />
                    : <DockChat key={openings} conversationId={conversationId} />}
            </div>
        </section>
    )
}

function DockConversations({ currentId, onOpen }: { currentId: string | null, onOpen: (id: string) => void }) {
    const { result, load } = useLoaded(listChats)

    return (
        <Loaded result={result} what="your conversations" skeleton={<div className="-mx-2"><ConversationListSkeleton /></div>} onRetry={load}>
            {(conversations: Conversation[]) => conversations.length === 0 ? <p>No conversations yet.</p> : (
                <ul aria-label="Conversations" className="-mx-2 min-h-0 overflow-y-auto">
                    {conversations.map(({ id, title }) => (
                        <li key={id}>
                            <button
                                type="button"
                                title={title}
                                aria-current={id === currentId || undefined}
                                onClick={() => onOpen(id)}
                                className={`block w-full cursor-pointer truncate rounded-md px-3 py-1.5 text-left text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${id === currentId ? 'bg-background-mute font-semibold text-heading' : 'hover:bg-sidebar-hover hover:text-sidebar-hover-foreground'}`}
                            >
                                {title}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </Loaded>
    )
}

/** The conversation that was open when this appeared, or a new one, which stays here once it starts. */
function DockChat({ conversationId }: { conversationId: string | null }) {
    const [loadedId] = useState(conversationId)

    return loadedId
        ? <DockEarlierMessages id={loadedId} />
        : <DockMessages conversationId={conversationId} earlier={[]} />
}

function DockEarlierMessages({ id }: { id: string }) {
    const { result, load } = useLoaded(useCallback(() => listMessages(id), [id]))

    return (
        <Loaded result={result} what="this conversation" skeleton={<ConversationSkeleton />} onRetry={load}>
            {(messages: ChatMessage[]) => <DockMessages conversationId={id} earlier={messages} />}
        </Loaded>
    )
}

/** `earlier` are the messages sent before this appeared. The first one of a new conversation creates it. */
function DockMessages({ conversationId, earlier }: { conversationId: string | null, earlier: ChatMessage[] }) {
    const [sent, setSent] = useState<ChatMessage[]>([])
    const messages = [...earlier, ...sent]

    const isShown = useRef(false)
    useEffect(() => {
        isShown.current = true
        return () => { isShown.current = false }
    }, [])

    async function start(body: string) {
        const result = await startChat(body)
        // Not when another one was opened, or the chat closed, meanwhile: it is in the list.
        if (result.ok && isShown.current) {
            setSent([result.data.message])
            openConversation(result.data.conversation.id)
        }
        return result
    }

    async function add(id: string, body: string) {
        const result = await addMessage(id, body)
        if (result.ok) setSent((messages) => [...messages, result.data])
        return result
    }

    return (
        <>
            {messages.length > 0
                ? <MessageList messages={messages} />
                : <p className="min-h-0 flex-1">Write a message to start a conversation.</p>}
            <MessageForm
                conversationId={conversationId}
                onSend={(body) => conversationId ? add(conversationId, body) : start(body)}
                autoFocus
            />
        </>
    )
}

/** What a Server Action answers, asked when the component appears and again with `load`. Null while loading. */
function useLoaded<T>(action: () => Promise<Result<T>>) {
    const [result, setResult] = useState<Result<T> | null>(null)
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        let isCurrent = true
        action().catch(() => UNREACHABLE).then((answer) => isCurrent && setResult(answer))
        return () => { isCurrent = false }
    }, [action, attempt])

    function load() {
        setResult(null)
        setAttempt(attempt + 1)
    }

    return { result, load }
}

type LoadedProps<T> = {
    result: Result<T> | null
    what: string
    /** In the shape of the content, shown until there is a result. */
    skeleton: ReactNode
    onRetry: () => void
    children: (data: T) => ReactNode
}

function Loaded<T>({ result, what, skeleton, onRetry, children }: LoadedProps<T>) {
    if (!result) return skeleton
    if (result.ok) return children(result.data)

    return (
        <>
            <p role="alert" className="mb-3 wrap-anywhere text-danger">Could not load {what}: {result.message}</p>
            <div><Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button></div>
        </>
    )
}
