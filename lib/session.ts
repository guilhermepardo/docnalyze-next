import 'server-only'
import { EncryptJWT, errors, jwtDecrypt } from 'jose'
import { cookies } from 'next/headers'

/**
 * Stateless session: an encrypted cookie (JWE, A256GCM) that wraps the jwt-auth token
 * issued by the Laravel API. Next.js only uses it for optimistic checks; the API stays
 * the authority and validates the wrapped token on every request.
 */

export const SESSION_COOKIE = 'session'

export type SessionPayload = {
    token: string     // jwt-auth access token, sent to the API as a bearer token
    userId: string
    issuedAt: number  // ms since epoch
    expiresAt: number // ms since epoch, mirrors the API token's expiry
}

/** Shape of the API's /auth/login, /auth/google and /auth/refresh responses. */
export type TokenResponse = {
    access_token: string
    token_type: 'bearer'
    expires_in: number // seconds
    user: { id: string }
}

let key: Uint8Array | undefined

// Read on first use, not at import, so a build without the secret still succeeds.
function encryptionKey(): Uint8Array {
    if (key) return key
    const secret = process.env.SESSION_SECRET
    const bytes = secret ? Buffer.from(secret, 'base64') : undefined
    if (bytes?.length !== 32) {
        throw new Error('SESSION_SECRET must be 32 bytes encoded as base64 (openssl rand -base64 32).')
    }
    return (key = new Uint8Array(bytes))
}

export function cookieOptions(expiresAt: number) {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        expires: new Date(expiresAt),
    } as const
}

export function payloadFrom({ access_token, expires_in, user }: TokenResponse): SessionPayload {
    const now = Date.now()
    return { token: access_token, userId: String(user.id), issuedAt: now, expiresAt: now + expires_in * 1000 }
}

export async function encrypt(payload: SessionPayload): Promise<string> {
    return new EncryptJWT(payload)
        .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
        .setIssuedAt(Math.floor(payload.issuedAt / 1000))
        .setExpirationTime(Math.floor(payload.expiresAt / 1000))
        .encrypt(encryptionKey())
}

/** Returns null for a missing, tampered or expired cookie. */
export async function decrypt(value: string | undefined): Promise<SessionPayload | null> {
    if (!value) return null
    try {
        const { payload } = await jwtDecrypt<SessionPayload>(value, encryptionKey())
        return typeof payload.token === 'string' && typeof payload.userId === 'string' ? payload : null
    } catch (e) {
        if (e instanceof errors.JOSEError) return null
        throw e
    }
}

/**
 * jwt-auth only refreshes a token that is still valid (the route sits behind auth:api),
 * so refresh once half of the token's lifetime has passed rather than waiting for expiry.
 */
export function shouldRefresh({ issuedAt, expiresAt }: SessionPayload, now = Date.now()): boolean {
    return now >= issuedAt + (expiresAt - issuedAt) / 2
}

/** Swaps the token for a new one. Returns null when the API refuses or cannot be reached. */
export async function refresh(session: SessionPayload): Promise<SessionPayload | null> {
    try {
        const res = await fetch(`${process.env.DOCNALYZE_API_URL}/auth/refresh`, {
            method: 'POST',
            headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
            cache: 'no-store',
        })
        return res.ok ? payloadFrom(await res.json()) : null
    } catch {
        return null
    }
}

// Cookie helpers for Server Components, Server Actions and Route Handlers.
// Proxy works on the request/response objects instead.

export async function getSession(): Promise<SessionPayload | null> {
    return decrypt((await cookies()).get(SESSION_COOKIE)?.value)
}

/** Only callable from Server Actions and Route Handlers. */
export async function createSession(response: TokenResponse): Promise<void> {
    const payload = payloadFrom(response)
    ;(await cookies()).set(SESSION_COOKIE, await encrypt(payload), cookieOptions(payload.expiresAt))
}

/** Only callable from Server Actions and Route Handlers. */
export async function deleteSession(): Promise<void> {
    (await cookies()).delete(SESSION_COOKIE)
}
