import Echo from 'laravel-echo'
import Pusher from 'pusher-js'

let echo: Echo<'reverb'> | null = null

/**
 * This tab's WebSocket connection to the API's Reverb server, opened on first use. Browser only:
 * call it from effects and event handlers. Null without NEXT_PUBLIC_REVERB_APP_KEY.
 */
export function getEcho(): Echo<'reverb'> | null {
    if (echo) return echo

    const key = process.env.NEXT_PUBLIC_REVERB_APP_KEY
    if (!key) return null

    const tls = process.env.NEXT_PUBLIC_REVERB_SCHEME === 'https'
    const port = Number(process.env.NEXT_PUBLIC_REVERB_PORT) || (tls ? 443 : 80)

    return (echo = new Echo({
        broadcaster: 'reverb',
        Pusher,
        key,
        wsHost: process.env.NEXT_PUBLIC_REVERB_HOST || window.location.hostname,
        wsPort: port,
        wssPort: port,
        forceTLS: tls,
        enabledTransports: ['ws', 'wss'],
        authEndpoint: '/broadcasting/auth', // app/broadcasting/auth/route.ts
    }))
}

/** Closes the connection; the next getEcho() opens a new one. */
export function disconnectEcho(): void {
    echo?.disconnect()
    echo = null
}
