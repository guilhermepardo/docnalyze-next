'use client'

import Link from 'next/link'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import LocalDateTime from '@/components/ui/local-date-time'
import Skeleton from '@/components/ui/skeleton'
import { viewFileHref } from '@/lib/file-links'
import { onNotificationsChanged } from '@/lib/notification-changes'
import type { Notification, NotificationList } from '@/lib/notifications'
import { fullName } from '@/lib/user-names'
import { listNotifications, markAllRead, markRead } from './actions'

const UNREACHABLE = { ok: false, message: 'The server could not be reached.' } as const
const unreachable = () => UNREACHABLE

/** The most the badge has room for. */
const MAX_BADGE_COUNT = 99

/** As many as the API sends at a time. */
const PAGE_SIZE = 5

/** Puts the latest page, just loaded, over the list shown, keeping the older ones already loaded under it. */
function withLatest(list: NotificationList | null, latest: NotificationList): NotificationList {
    const last = latest.notifications.at(-1)
    // Nothing in common: so many are new that some may be missing between the two.
    const isJoined = list?.notifications.some(({ id }) => latest.notifications.some((n) => n.id === id))
    if (!list || !last || !latest.has_more || !isJoined) return latest

    const older = list.notifications.filter(({ id }) => id < last.id) // The IDs sort by time.
    if (older.length === 0) return latest
    return { ...latest, notifications: [...latest.notifications, ...older], has_more: list.has_more }
}

/** Without the older ones loaded by scrolling. */
function firstPage(list: NotificationList | null): NotificationList | null {
    if (!list || list.notifications.length <= PAGE_SIZE) return list
    return { ...list, notifications: list.notifications.slice(0, PAGE_SIZE), has_more: true }
}

/** Loads the latest page, again for as long as `isStale` was set meanwhile. */
async function loadLatest(isStale: { current: boolean }) {
    let result: Awaited<ReturnType<typeof listNotifications>>
    do {
        isStale.current = false
        result = await listNotifications().catch(unreachable)
    } while (isStale.current)
    return result
}

/** The signed-in user's unread count, and the list of their notifications when opened: older ones load on scrolling down. */
export default function NotificationBell() {
    const panelId = useId()
    const button = useRef<HTMLButtonElement>(null)
    const panel = useRef<HTMLDivElement>(null)
    /** Null until first loaded. */
    const [list, setList] = useState<NotificationList | null>(null)
    const [error, setError] = useState('')
    const [loadingOlder, setLoadingOlder] = useState(false)
    const [olderError, setOlderError] = useState('')
    const listEnd = useRef<HTMLDivElement>(null)

    // Requests made while loading share one more load, so a burst of changes takes few requests.
    const loading = useRef<Promise<void> | null>(null)
    const isStale = useRef(false)
    const load = useCallback((): Promise<void> => {
        isStale.current = true
        return (loading.current ??= loadLatest(isStale).then((result) => {
            loading.current = null
            if (result.ok) setList((current) => withLatest(current, result.data))
            setError(result.ok ? '' : `Could not load the notifications: ${result.message}`)
        }))
    }, [])

    /** Goes up when some are marked as read: a page being loaded may still have them unread. */
    const reads = useRef(0)
    const loadOlder = useCallback(async (before: string) => {
        setLoadingOlder(true)
        setOlderError('')
        let result: Awaited<ReturnType<typeof listNotifications>>
        let readsBefore: number
        do {
            readsBefore = reads.current
            result = await listNotifications(before).catch(unreachable)
        } while (reads.current !== readsBefore)

        if (result.ok) {
            const { notifications, has_more } = result.data
            setList((current) => {
                // The list started over meanwhile: these no longer follow its last one.
                if (current?.notifications.at(-1)?.id !== before) return current
                return { ...current, notifications: [...current.notifications, ...notifications], has_more }
            })
        } else {
            setOlderError(`Could not load older notifications: ${result.message}`)
        }
        setLoadingOlder(false)
    }, [])

    // Loads the next page when the end of the list scrolls into view, and again until it is out of view.
    // While the panel is closed, it never is.
    const lastId = list?.notifications.at(-1)?.id
    const canLoadOlder = !!list?.has_more && !loadingOlder && !olderError
    useEffect(() => {
        if (!canLoadOlder || !lastId) return
        const observer = new IntersectionObserver(
            (entries) => entries.some((entry) => entry.isIntersecting) && loadOlder(lastId),
            { root: panel.current },
        )
        observer.observe(listEnd.current!)
        return () => observer.disconnect()
    }, [canLoadOlder, lastId, loadOlder])

    useEffect(() => {
        const stopListening = onNotificationsChanged(load)
        load()
        return stopListening
    }, [load])

    // Its place is only worked out when it opens.
    useEffect(() => {
        const close = () => panel.current?.hidePopover()
        window.addEventListener('resize', close)
        return () => window.removeEventListener('resize', close)
    }, [])

    function onToggle(isOpening: boolean) {
        if (!isOpening) {
            // Opens at the top next time, with the older ones loaded anew: they may have changed.
            setList(firstPage)
            setOlderError('')
            return
        }
        const { bottom, right } = button.current!.getBoundingClientRect()
        panel.current!.style.top = `${bottom + 8}px`
        // Its right edge under the bell's, unless its width (w-96, 24rem) would take it past the left of the window.
        panel.current!.style.left = `max(0.5rem, ${right}px - 24rem)`
        load() // Some may have been read in another tab.
    }

    /** Shows them as read at once, then saves it. */
    async function read(isRead: (notification: Notification) => boolean, unreadCount: number, save: typeof markAllRead) {
        const now = new Date().toISOString()
        reads.current++
        setList((current) => current && {
            ...current,
            notifications: current.notifications.map((n) => (!n.read_at && isRead(n) ? { ...n, read_at: now } : n)),
            unread_count: unreadCount,
        })
        const result = await save().catch(unreachable)
        reads.current++
        if (!result.ok) setList(firstPage) // Loading only corrects the first page.
        // Also when saved: a list being loaded may still have them unread.
        await load()
        if (!result.ok) setError(`Could not mark as read: ${result.message}`)
    }

    function open(notification: Notification) {
        panel.current?.hidePopover()
        if (notification.read_at || !list) return
        read(({ id }) => id === notification.id, Math.max(0, list.unread_count - 1), () => markRead(notification.id))
    }

    const unread = list?.unread_count ?? 0

    return (
        <>
            <button
                ref={button}
                type="button"
                popoverTarget={panelId}
                aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
                className="relative inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-nav-foreground transition-colors duration-150 hover:bg-nav-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nav-foreground"
            >
                <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
                </svg>
                {unread > 0 && (
                    <span aria-hidden className="absolute -top-0.5 -right-0.5 min-w-4.5 rounded-full bg-nav-foreground px-1 text-center text-xs leading-4.5 font-semibold text-primary">
                        {unread > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : unread}
                    </span>
                )}
            </button>

            {/* In the top layer, over the PDF viewer. The browser closes it on Escape or a click outside. */}
            <div
                ref={panel}
                id={panelId}
                popover="auto"
                role="region"
                aria-label="Notifications"
                onBeforeToggle={(e) => onToggle(e.newState === 'open')}
                className="fixed inset-auto m-0 max-h-[min(32rem,75dvh)] w-96 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-md border border-border bg-background text-foreground shadow-lg"
            >
                <header className="sticky top-0 flex min-h-12 items-center justify-between gap-3 border-b border-border bg-background px-4 py-2">
                    <h2 className="font-semibold text-heading">Notifications</h2>
                    {unread > 0 && (
                        <button
                            type="button"
                            onClick={() => read(() => true, 0, markAllRead)}
                            className="cursor-pointer rounded text-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
                        >
                            Mark all as read
                        </button>
                    )}
                </header>

                {error && (
                    <p role="alert" className="px-4 py-3 text-sm wrap-anywhere text-danger">
                        {error}{' '}
                        <button type="button" onClick={load} className="cursor-pointer underline">Try again</button>
                    </p>
                )}
                {!list && !error && (
                    <div role="status">
                        <span className="sr-only">Loading notifications…</span>
                        <NotificationsSkeleton count={4} />
                    </div>
                )}
                {list?.notifications.length === 0 && (
                    <p className="px-4 py-3 text-sm opacity-75">Nothing yet. Files shared with you and new comments show up here.</p>
                )}

                {list && list.notifications.length > 0 && (
                    <ul>
                        {list.notifications.map((notification) => (
                            <li key={notification.id} className="border-b border-border last:border-b-0">
                                <NotificationLink notification={notification} onOpen={() => open(notification)} />
                            </li>
                        ))}
                    </ul>
                )}
                {olderError && lastId && (
                    <p role="alert" className="px-4 py-3 text-sm wrap-anywhere text-danger">
                        {olderError}{' '}
                        <button type="button" onClick={() => loadOlder(lastId)} className="cursor-pointer underline">Try again</button>
                    </p>
                )}
                {list?.has_more && !olderError && (
                    <div ref={listEnd} role="status" className="border-t border-border">
                        <span className="sr-only">Loading older notifications…</span>
                        <NotificationsSkeleton count={2} />
                    </div>
                )}
            </div>
        </>
    )
}

/** In the shape of {@link NotificationLink}: unread dot, two lines of text, and date. */
function NotificationsSkeleton({ count }: { count: number }) {
    return (
        <div aria-hidden="true">
            {['w-3/5', 'w-2/5', 'w-3/4', 'w-1/2'].slice(0, count).map((width) => (
                <div key={width} className="flex gap-3 border-b border-border px-4 py-3 last:border-b-0">
                    <Skeleton className="mt-1.5 size-2 shrink-0 rounded-full" />
                    <div className="flex min-w-0 flex-1 flex-col gap-2 py-0.5">
                        <Skeleton className="h-3.5 w-full" />
                        <Skeleton className={`h-3.5 ${width}`} />
                        <Skeleton className="h-3 w-24" />
                    </div>
                </div>
            ))}
        </div>
    )
}

function NotificationLink({ notification, onOpen }: { notification: Notification, onOpen: () => void }) {
    const { actor, file, comment, created_at, read_at } = notification
    const action = !comment ? 'shared' : comment.parent_id ? 'replied to a comment on' : 'commented on'

    return (
        <Link
            href={viewFileHref(file.id, file.original_filename, '/recent', comment ?? undefined)}
            prefetch={false}
            onClick={onOpen}
            className="flex gap-3 px-4 py-3 text-sm outline-none hover:bg-sidebar-hover focus-visible:bg-sidebar-hover focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
        >
            <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${read_at ? '' : 'bg-primary'}`} />
            <span className="flex min-w-0 flex-col gap-1">
                <span className="wrap-anywhere">
                    {!read_at && <span className="sr-only">Unread: </span>}
                    <strong className="font-semibold text-heading">{fullName(actor)}</strong> {action}{' '}
                    <strong className="font-semibold text-heading">{file.original_filename}</strong>
                    {!comment && ' with you'}
                </span>
                {comment && <span className="line-clamp-2 wrap-anywhere opacity-75">{comment.excerpt}</span>}
                <span className="text-xs opacity-75"><LocalDateTime iso={created_at} /></span>
            </span>
        </Link>
    )
}
