import { useSyncExternalStore } from 'react'

/**
 * How the chat is shown, and what it shows outside its own page. Kept outside React: the page, the chat
 * over the other pages and the navbar share it, and it stays open across navigation. Browser only.
 */

/** Its own page (/chat), or over any other page: in a floating window, or in a panel on the right. */
export type ChatView = 'page' | 'floating' | 'panel'

export type ChatDimension = 'width' | 'height'

type ChatState = {
    /** The one chosen last, kept in this browser. */
    view: ChatView
    /** Over the other pages, in pixels, kept in this browser; null until the user changes it. */
    width: number | null
    /** The same, for the floating window. */
    height: number | null
    /** Whether it is open over the other pages. */
    isOpen: boolean
    /** The conversation open there; null for a new one. */
    conversationId: string | null
    /** What was written and not sent yet, by conversation, so that it survives a change of view. */
    drafts: Record<string, string>
}

const VIEW_STORAGE_KEY = 'docnalyze-chat-view'
const SIZE_STORAGE_KEYS = { width: 'docnalyze-chat-width', height: 'docnalyze-chat-height' }
/** In pixels. Narrower than this, the buttons in its header no longer fit; shorter, few messages would show. */
export const MIN_CHAT_SIZE = 320
const NEW_CONVERSATION = 'new'
const INITIAL: ChatState = { view: 'page', width: null, height: null, isOpen: false, conversationId: null, drafts: {} }

let state: ChatState = typeof window === 'undefined' ? INITIAL : { ...INITIAL, view: savedView(), width: savedSize('width'), height: savedSize('height') }
/** Where the chat goes back to when it leaves its own page. */
let lastPage = '/documents'
const listeners = new Set<() => void>()

/** Storage can throw in private mode. */
function savedView(): ChatView {
    try {
        const saved = localStorage.getItem(VIEW_STORAGE_KEY)
        if (saved === 'floating' || saved === 'panel') return saved
    } catch {}
    return 'page'
}

function savedSize(dimension: ChatDimension): number | null {
    try {
        const saved = Number(localStorage.getItem(SIZE_STORAGE_KEYS[dimension]))
        if (saved >= MIN_CHAT_SIZE && Number.isFinite(saved)) return saved
    } catch {}
    return null
}

function set(changes: Partial<ChatState>) {
    state = { ...state, ...changes }
    listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
}

export function useChatView(): ChatState {
    return useSyncExternalStore(subscribe, () => state, () => INITIAL)
}

/** The unsent text of a conversation, or of a new one when null, and how to change it. */
export function useDraft(conversationId: string | null): [string, (text: string) => void] {
    const key = conversationId ?? NEW_CONVERSATION
    const draft = useSyncExternalStore(subscribe, () => state.drafts[key] ?? '', () => '')
    return [draft, (text) => set({ drafts: { ...state.drafts, [key]: text } })]
}

/** Shows this conversation in another view. Returns the page that view needs, if not the current one. */
export function changeChatView(view: ChatView, conversationId: string | null, isOnChatPage: boolean): string | null {
    set({ view, conversationId, isOpen: view !== 'page' })
    try {
        localStorage.setItem(VIEW_STORAGE_KEY, view)
    } catch {} // Not kept; it still applies until the page is reloaded.

    if (view === 'page') return conversationId ? `/chat/${conversationId}` : '/chat'
    return isOnChatPage ? lastPage : null
}

/** The most the chat can take of the window, in pixels. Its max-width and max-height in chat-dock.tsx are the same. */
export function maxChatSize(dimension: ChatDimension): number {
    const max = dimension === 'width' ? window.innerWidth * 0.6 : window.innerHeight - 96
    return Math.max(MIN_CHAT_SIZE, max)
}

/** The width is of the floating window and the side panel alike; the height, only of the first. Kept within the limits. */
export function changeChatSize(dimension: ChatDimension, wanted: number) {
    const size = Math.max(MIN_CHAT_SIZE, Math.min(wanted, maxChatSize(dimension)))
    set({ [dimension]: size })
    try {
        localStorage.setItem(SIZE_STORAGE_KEYS[dimension], String(size))
    } catch {} // Not kept; it still applies until the page is reloaded.
}

/** Null for a new conversation. */
export function openConversation(conversationId: string | null) {
    set({ conversationId })
}

/** Opens or closes it over the current page: in the side panel if that was the last view, otherwise floating. */
export function toggleChat() {
    if (state.view === 'page') changeChatView('floating', state.conversationId, false)
    else set({ isOpen: !state.isOpen })
}

export function rememberPage(url: string) {
    lastPage = url
}

/** Closes the chat and forgets what was in it, on sign-out. */
export function resetChat() {
    set({ ...INITIAL, view: state.view, width: state.width, height: state.height })
    lastPage = '/documents'
}
