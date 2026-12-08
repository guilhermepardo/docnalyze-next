import { api, ApiError } from '@/lib/api'

/**
 * Authorizes a private WebSocket channel subscription. The JWT lives in an httpOnly cookie the browser
 * cannot read, so Echo posts here (same origin, cookie included) and this forwards the request to the
 * API's `POST /broadcasting/auth` with the token as a Bearer header.
 */
export async function POST(request: Request) {
    const { socket_id, channel_name } = await request.json().catch(() => ({}))
    if (typeof socket_id !== 'string' || typeof channel_name !== 'string') {
        return Response.json({ message: 'socket_id and channel_name are required.' }, { status: 422 })
    }

    try {
        return Response.json(await api.post('/broadcasting/auth', { socket_id, channel_name }))
    } catch (e) {
        if (e instanceof ApiError) return Response.json(e.body, { status: e.status })
        throw e
    }
}
