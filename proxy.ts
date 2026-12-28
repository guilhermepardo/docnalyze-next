import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, cookieOptions, decrypt, encrypt, refresh, shouldRefresh } from '@/lib/session'

// Everything not listed here needs a session. A signed-in user is sent to the upload page instead.
const AUTH_ROUTES = new Set(['/sign-in', '/sign-up', '/forgot-password'])

/**
 * Optimistic checks only: reads the session cookie, never asks the API whether the token
 * is still valid (the API answers that on every call, see lib/api.ts). The one API call
 * made here is the token refresh, at most once per half token lifetime.
 */
export default async function proxy(req: NextRequest) {
    const path = req.nextUrl.pathname
    const cookie = req.cookies.get(SESSION_COOKIE)?.value

    let session = await decrypt(cookie)
    let renewed: string | undefined

    if (session && shouldRefresh(session)) {
        // On failure keep the current token: it is still valid until expiresAt. A concurrent request may
        // have refreshed it already: the API then accepts it for JWT_BLACKLIST_GRACE_PERIOD more seconds.
        const next = await refresh(session)
        if (next) {
            session = next
            renewed = await encrypt(next)
        }
    }

    let res: NextResponse
    if (!session && !AUTH_ROUTES.has(path)) {
        res = NextResponse.redirect(new URL('/sign-in', req.nextUrl))
    } else if (session && (path === '/' || AUTH_ROUTES.has(path))) {
        // There is no page at /: it only leads to the upload page or, signed out, to /sign-in.
        res = NextResponse.redirect(new URL('/upload', req.nextUrl))
    } else if (renewed) {
        // Hand the new cookie to this request's render too, not just to the browser.
        req.cookies.set(SESSION_COOKIE, renewed)
        res = NextResponse.next({ request: { headers: req.headers } })
    } else {
        res = NextResponse.next()
    }

    if (renewed && session) res.cookies.set(SESSION_COOKIE, renewed, cookieOptions(session.expiresAt))
    else if (cookie && !session) res.cookies.delete(SESSION_COOKIE)

    return res
}

export const config = {
    matcher: [
        // Skip Next.js internals, the session-expired handler and static assets. Also channel auth
        // and the PDF viewer's requests: they check the session themselves, and must not race a page request
        // (or, for the viewer's many parallel ones, each other) to refresh the same token.
        '/((?!_next/static|_next/image|session-expired$|broadcasting/auth$|pdfviewer/|.*\\.(?:ico|png|jpe?g|gif|svg|webp|txt|xml)$).*)',
    ],
}
