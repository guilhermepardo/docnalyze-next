import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE } from '@/lib/session'

/**
 * Reached when the API rejects a token the session cookie still holds (revoked, refreshed
 * elsewhere, or a rotated API secret). Server Components cannot delete cookies, so lib/api.ts
 * redirects here; without this, Proxy would bounce the user from /sign-in back to /upload.
 */
export function GET(req: NextRequest) {
    const res = NextResponse.redirect(new URL('/sign-in', req.url))
    res.cookies.delete(SESSION_COOKIE)
    return res
}
