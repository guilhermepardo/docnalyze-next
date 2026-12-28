/** Less than half the lifetime of the API's token (60 minutes by default), after which proxy.ts refreshes it. */
const PING_INTERVAL_MS = 5 * 60 * 1000

/**
 * Keeps the user signed in while they use a page that may send nothing through proxy.ts for a long time, for
 * as long as the tab is visible. Returns what stops it.
 */
export function keepSessionAlive() {
    const ping = () => {
        if (document.visibilityState !== 'visible') return
        // Not followed: signed out, proxy.ts redirects to /sign-in. A failed ping is made up for by the next.
        fetch('/keep-alive', { method: 'POST', redirect: 'manual' }).catch(() => {})
    }
    const timer = setInterval(ping, PING_INTERVAL_MS)
    document.addEventListener('visibilitychange', ping)
    return () => {
        clearInterval(timer)
        document.removeEventListener('visibilitychange', ping)
    }
}
