'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Button from '@/components/ui/button'
import FileIcon from '@/components/ui/file-icon'
import Skeleton from '@/components/ui/skeleton'
import type { FileUser } from '@/lib/files'
import { fullName } from '@/lib/user-names'
import { findUsers, listContacts, listSharedUsers, removeShare, share } from './actions'

/** The fewest characters the API searches with. */
const MIN_SEARCH_LENGTH = 2
/** Wait this long after the last keystroke, so typing a name sends one request. */
const SEARCH_DELAY_MS = 300

const UNREACHABLE = { ok: false, message: 'The server could not be reached.' } as const

type ShareFilePanelProps = {
    /** One of the user's own files: only its owner can share it. */
    file: { id: string, name: string }
    onClose: () => void
}

/**
 * Side panel where a file's owner sees who has access to it, and gives or removes it. Focusing the
 * search lists the owner's contacts; typing searches them, and finds anyone else by their exact email.
 *
 * Open for as long as it is mounted. Give it the file's ID as `key`, so each file starts over.
 */
export default function ShareFilePanel({ file, onClose }: ShareFilePanelProps) {
    const titleId = useId()
    const closeButton = useRef<HTMLButtonElement>(null)

    const input = useRef<HTMLInputElement>(null)
    /** Set while loading and once loaded; a failure clears it, so it can be tried again. */
    const contactsRequested = useRef(false)
    const [contactsState, setContactsState] = useState<'idle' | 'loading' | 'done'>('idle')
    const [contacts, setContacts] = useState<FileUser[]>([])
    const [contactsError, setContactsError] = useState('')
    const sharedHeading = useRef<HTMLHeadingElement>(null)
    /** Null until loaded: the users found get no buttons before. */
    const [sharedUsers, setSharedUsers] = useState<FileUser[] | null>(null)
    const [sharesError, setSharesError] = useState('')

    const [query, setQuery] = useState('')
    /** The API's latest answer, only used while `text` is still what is typed. */
    const [search, setSearch] = useState<{ text: string, users: FileUser[] | null, error: string } | null>(null)
    const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

    /** Users being given access or losing it. */
    const [pendingUserIds, setPendingUserIds] = useState<string[]>([])
    const [actionError, setActionError] = useState('')

    // Not the input, whose first focus loads the contacts.
    useEffect(() => {
        const focusedBefore = document.activeElement
        closeButton.current?.focus({ preventScroll: true })
        return () => {
            clearTimeout(searchTimer.current)
            if (focusedBefore instanceof HTMLElement) focusedBefore.focus({ preventScroll: true })
        }
    }, [])

    useEffect(() => {
        function onKeyDown(e: KeyboardEvent) {
            // Already handled when it closed a context menu opened over the panel.
            if (e.key === 'Escape' && !e.defaultPrevented) onClose()
        }
        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
    }, [onClose])

    const loadSharedUsers = useCallback(async () => {
        const result = await listSharedUsers(file.id).catch(() => UNREACHABLE)
        if (result.ok) setSharedUsers(result.data)
        else setSharesError(result.message)
    }, [file.id])

    // As soon as the panel opens. Once: React runs effects again when a hidden page is shown.
    const sharesRequested = useRef(false)
    useEffect(() => {
        if (sharesRequested.current) return
        sharesRequested.current = true
        loadSharedUsers()
    }, [loadSharedUsers])

    async function loadContacts() {
        if (contactsRequested.current) return
        contactsRequested.current = true
        setContactsState('loading')
        setContactsError('')
        const result = await listContacts().catch(() => UNREACHABLE)
        setContactsState('done')
        contactsRequested.current = result.ok
        if (result.ok) setContacts(result.data)
        else setContactsError(result.message)
    }

    function retry() {
        if (sharesError) {
            setSharesError('')
            loadSharedUsers()
        }
        input.current?.focus() // The button goes away.
        if (contactsError) loadContacts()
    }

    const text = query.trim()
    const searchesEveryone = text.length >= MIN_SEARCH_LENGTH
    const answer = searchesEveryone && search?.text === text ? search : null
    const isShared = ({ id }: FileUser) => sharedUsers && sharedUsers.some((user) => user.id === id)
    // Without a search, the contacts left to share with: the others are listed above. While searching,
    // the matching contacts at once, then the API's results when they arrive.
    const shownUsers = !text
        ? contacts.filter((user) => !isShared(user))
        : answer?.users ?? contacts.filter((user) => matches(user, text))

    const loadingUsers = text ? searchesEveryone && !answer : contactsState === 'loading'

    function changeQuery(value: string) {
        setQuery(value)
        const next = value.trim()
        if (next === text) return // Only spaces around it changed: the search under way still applies.
        clearTimeout(searchTimer.current)
        setSearch(null)
        if (next.length >= MIN_SEARCH_LENGTH) searchTimer.current = setTimeout(() => runSearch(next), SEARCH_DELAY_MS)
    }

    async function runSearch(text: string) {
        const result = await findUsers(text).catch(() => UNREACHABLE)
        setSearch(result.ok ? { text, users: result.data, error: '' } : { text, users: null, error: result.message })
    }

    async function toggleShare(user: FileUser, wasShared: boolean) {
        setActionError('')
        setPendingUserIds((ids) => [...ids, user.id])
        const result = await (wasShared ? removeShare(file.id, user.id) : share(file.id, user.email)).catch(() => UNREACHABLE)
        setPendingUserIds((ids) => ids.filter((id) => id !== user.id))

        if (!result.ok) {
            setActionError(wasShared
                ? `Could not remove ${fullName(user)}'s access to "${file.name}": ${result.message}`
                : `Could not share "${file.name}" with ${fullName(user)}: ${result.message}`)
            return
        }

        setSharedUsers((users) => {
            const others = (users ?? []).filter(({ id }) => id !== user.id)
            return wasShared ? others : [...others, user]
        })
        // The API makes them a contact too. They stay one once removed, so a mistake can be undone.
        if (!wasShared) setContacts((known) => known.some(({ id }) => id === user.id) ? known : [user, ...known])
    }

    const errors = [
        contactsError && `Could not load your contacts: ${contactsError}`,
        answer?.error && `Could not search users: ${answer.error}`,
        sharesError && `Could not load who "${file.name}" is shared with: ${sharesError}`,
        actionError,
    ].filter(Boolean)

    return (
        <aside
            role="dialog"
            aria-labelledby={titleId}
            className="fixed inset-y-0 right-0 z-10 flex w-90 max-w-full flex-col border-l border-border bg-background-soft shadow-xl transition-transform duration-200 motion-reduce:transition-none starting:translate-x-full"
        >
            <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
                <h2 id={titleId} className="text-xl font-semibold text-heading">Share File</h2>
                <button
                    ref={closeButton}
                    type="button"
                    aria-label="Close"
                    onClick={onClose}
                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md hover:bg-background-mute focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-ring"
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-none stroke-current stroke-2" strokeLinecap="round">
                        <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto p-6">
                <p className="mb-1.5 text-sm opacity-75">File</p>
                <p title={file.name} className="flex items-center gap-2 font-semibold text-heading">
                    <FileIcon />
                    <span className="truncate">{file.name}</span>
                </p>

                <section className="mt-6">
                    <h3 ref={sharedHeading} tabIndex={-1} className="text-sm opacity-75 outline-none">Shared with</h3>
                    {sharedUsers && sharedUsers.length > 0 ? (
                        // Scrolls by itself, so a long list does not push the search away.
                        <ul aria-label="Shared with" className="mt-1 max-h-60 overflow-y-auto">
                            {sharedUsers.map((user) => (
                                <UserRow
                                    key={user.id}
                                    user={user}
                                    fileName={file.name}
                                    isShared
                                    pending={pendingUserIds.includes(user.id)}
                                    onToggle={(user) => {
                                        sharedHeading.current?.focus() // The row goes away.
                                        toggleShare(user, true)
                                    }}
                                />
                            ))}
                        </ul>
                    ) : !sharesError && (sharedUsers ? (
                        <p role="status" className="mt-1 text-sm">Not shared with anyone yet.</p>
                    ) : (
                        <div role="status" className="mt-1">
                            <span className="sr-only">Loading who the file is shared with…</span>
                            <UserRowsSkeleton count={2} />
                        </div>
                    ))}
                </section>

                <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-6">
                    <label className="flex flex-col gap-1.5 text-sm">
                        <span className="opacity-75">Add people</span>
                        <input
                            ref={input}
                            type="search"
                            value={query}
                            maxLength={255}
                            autoComplete="off"
                            placeholder="Name, or the full email of someone new"
                            onFocus={loadContacts}
                            onChange={(e) => changeQuery(e.target.value)}
                            className="h-10 w-full rounded-md border border-field-border bg-field px-3 text-base text-foreground outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-sm placeholder:text-field-placeholder hover:not-focus:border-field-border-hover focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-accent-ring"
                        />
                    </label>
                </form>

                {errors.map((error) => (
                    <p key={error} role="alert" className="mt-3 text-sm wrap-anywhere text-danger">{error}</p>
                ))}

                {(contactsError || sharesError) && (
                    <div className="mt-3"><Button variant="secondary" size="sm" onClick={retry}>Try again</Button></div>
                )}

                <p role="status" className={loadingUsers ? 'sr-only' : 'mt-4 text-sm wrap-anywhere opacity-75 empty:hidden'}>{statusText()}</p>

                {shownUsers.length > 0 && (
                    <ul aria-label="Users" className="mt-2">
                        {shownUsers.map((user) => (
                            <UserRow
                                key={user.id}
                                user={user}
                                fileName={file.name}
                                isShared={isShared(user)}
                                pending={pendingUserIds.includes(user.id)}
                                onToggle={toggleShare}
                            />
                        ))}
                    </ul>
                )}
                {/* After the contacts that match already, if any. */}
                {loadingUsers && <div className="mt-2"><UserRowsSkeleton count={shownUsers.length > 0 ? 1 : 3} /></div>}
            </div>
        </aside>
    )

    function statusText(): string {
        if (!text) {
            if (contactsState === 'loading') return 'Loading your contacts…'
            if (shownUsers.length > 0) return 'Your contacts'
            if (contactsState === 'idle' || contactsError) return ''
            if (contacts.length > 0) return 'This file is shared with all your contacts.'
            return 'No contacts yet. People you share files with, or who share files with you, are added here. Enter someone\'s full email address to find them.'
        }
        if (!searchesEveryone) return `Type at least ${MIN_SEARCH_LENGTH} characters to search.`
        if (!answer) return 'Searching…'
        if (shownUsers.length > 0) return `Users matching "${text}"`
        return answer.error ? '' : 'No users found.'
    }
}

type UserRowProps = {
    user: FileUser
    fileName: string
    /** Null while unknown. */
    isShared: boolean | null
    pending: boolean
    onToggle: (user: FileUser, isShared: boolean) => void
}

function UserRow({ user, fileName, isShared, pending, onToggle }: UserRowProps) {
    const name = fullName(user)

    return (
        <li className="flex items-center gap-3 rounded-md p-2 hover:bg-background-mute">
            <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {name.charAt(0).toUpperCase()}
            </span>
            <span className="flex min-w-0 flex-1 flex-col leading-tight">
                <span title={name} className="truncate font-semibold text-heading">{name}</span>
                <span title={user.email} className="truncate text-sm opacity-75">{user.email}</span>
            </span>
            {isShared !== null && (
                <Button
                    size="sm"
                    variant={isShared ? 'danger' : 'primary'}
                    disabled={pending}
                    aria-label={isShared ? `Remove ${name}'s access to ${fileName}` : `Share ${fileName} with ${name}`}
                    onClick={() => onToggle(user, isShared)}
                >
                    {isShared ? (pending ? 'Removing…' : 'Remove Share') : (pending ? 'Sharing…' : 'Share File')}
                </Button>
            )}
        </li>
    )
}

/** In the shape of {@link UserRow}: initial, name over email, and button. */
function UserRowsSkeleton({ count }: { count: number }) {
    return (
        <div aria-hidden="true">
            {['w-3/5', 'w-2/5', 'w-1/2'].slice(0, count).map((width) => (
                <div key={width} className="flex items-center gap-3 p-2">
                    <Skeleton className="size-8 shrink-0 rounded-full" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-0.5">
                        <Skeleton className={`h-4 ${width}`} />
                        <Skeleton className="h-3 w-4/5" />
                    </div>
                    <Skeleton className="h-8 w-24 shrink-0" />
                </div>
            ))}
        </div>
    )
}

function matches(user: FileUser, text: string): boolean {
    const wanted = text.toLowerCase()
    return fullName(user).toLowerCase().includes(wanted) || user.email.toLowerCase().includes(wanted)
}
