import 'server-only'
import { cookies } from 'next/headers'

/**
 * The signed-in user's ID, read from the `sub` claim of the JWT cookie, or null when signed out.
 * The token is not verified here: the ID only picks which private channel to subscribe to, and the
 * API checks the token itself when authorizing that subscription.
 */
export async function getSessionUserId(): Promise<string | null> {
    const token = (await cookies()).get('token')?.value
    if (!token) return null
    try {
        const payload = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8'))
        return typeof payload.sub === 'string' ? payload.sub : null
    } catch {
        return null
    }
}
