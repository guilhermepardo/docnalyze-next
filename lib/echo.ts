import Echo from 'laravel-echo'
import Pusher from 'pusher-js'

export type ReverbEcho = Echo<'reverb'>

/** What `POST /broadcasting/auth` answers for a private channel: the subscription signature. */
type ChannelAuthorization = { auth: string; channel_data?: string }

let echo: ReverbEcho | null = null

/**
 * The WebSocket connection to the API's Reverb server, opened on first use. Browser only.
 * Null when the app is not configured for it (no `NEXT_PUBLIC_REVERB_APP_KEY`).
 */
export function getEcho(): ReverbEcho | null {
    if (echo) return echo
    const key = process.env.NEXT_PUBLIC_REVERB_APP_KEY
    if (!key) {
        if (process.env.NODE_ENV === 'development')
            console.warn('NEXT_PUBLIC_REVERB_APP_KEY is not set: real-time events are disabled.')
        return null
    }

    const tls = process.env.NEXT_PUBLIC_REVERB_SCHEME === 'https'
    const port = Number(process.env.NEXT_PUBLIC_REVERB_PORT) || (tls ? 443 : 80)
    echo = new Echo({
        broadcaster: 'reverb',
        Pusher,
        key,
        wsHost: process.env.NEXT_PUBLIC_REVERB_HOST || window.location.hostname,
        wsPort: port,
        wssPort: port,
        forceTLS: tls,
        enabledTransports: ['ws', 'wss'],
        // Private channels are authorized through app/api/broadcasting/auth, which adds the JWT from the cookie.
        authorizer: (channel: { name: string }) => ({
            authorize: (
                socketId: string,
                callback: (error: Error | null, data: ChannelAuthorization | null) => void,
            ) => {
                fetch('/api/broadcasting/auth', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                    body: JSON.stringify({ socket_id: socketId, channel_name: channel.name }),
                })
                    .then(async (res) => {
                        if (!res.ok) throw new Error(`Channel authorization failed with status ${res.status}`)
                        callback(null, (await res.json()) as ChannelAuthorization)
                    })
                    .catch((e: unknown) => callback(e instanceof Error ? e : new Error(String(e)), null))
            },
        }),
    })
    return echo
}

/** Closes the connection (on sign-out); the next {@link getEcho} opens a new one. */
export function disconnectEcho() {
    echo?.disconnect()
    echo = null
}
