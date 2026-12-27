import { getSession } from '@/lib/session'

/**
 * Authorizes private channel subscriptions. Echo runs in the browser, which cannot read the API
 * token (it is encrypted in an httpOnly cookie), so the request is forwarded from here with it.
 * The API decides whether the user may join the channel (its routes/channels.php).
 *
 * Does not use lib/api.ts: that redirects on a 401, which means nothing to Echo's background request.
 */
export async function POST(req: Request) {
    const session = await getSession()
    if (!session) return Response.json({ message: 'Unauthenticated.' }, { status: 401 })

    const form = await req.formData().catch(() => null)
    const socketId = form?.get('socket_id')
    const channelName = form?.get('channel_name')
    if (typeof socketId !== 'string' || typeof channelName !== 'string') {
        return Response.json({ message: 'socket_id and channel_name are required.' }, { status: 422 })
    }

    try {
        const res = await fetch(`${process.env.DOCNALYZE_API_URL}/broadcasting/auth`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: `Bearer ${session.token}`,
            },
            body: JSON.stringify({ socket_id: socketId, channel_name: channelName }),
            cache: 'no-store',
        })
        return Response.json(await res.json(), { status: res.status })
    } catch {
        return Response.json({ message: 'The API could not be reached.' }, { status: 502 })
    }
}
