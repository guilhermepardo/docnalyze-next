import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { api } from './api'
import { getSession } from './session'

export type User = {
    id: string
    first_name: string
    last_name: string
    email: string
    email_verified_at: string | null
    created_at: string
    updated_at: string
}

// Memoized per request, so any number of components can ask without re-reading the cookie.
const readSession = cache(getSession)

/**
 * Use in pages, Server Actions and Route Handlers that need a signed-in user: Proxy only
 * redirects optimistically, this is the check to rely on. Redirects to /sign-in without a session.
 */
export const verifySession = cache(async (): Promise<{ userId: string }> => {
    const session = await readSession()
    if (!session) redirect('/sign-in')
    return { userId: session.userId }
})

/** From the session cookie alone, without asking the API: null when signed out. */
export const getOptionalUserId = cache(async (): Promise<string | null> => {
    return (await readSession())?.userId ?? null
})

/** For UI that only adapts to the visitor, like the navbar: null when signed out. */
export const getOptionalUser = cache(async (): Promise<User | null> => {
    if (!(await readSession())) return null
    return (await api.get<{ user: User }>('/auth/me')).user
})

/** The signed-in user; redirects to /sign-in without a session. */
export const getUser = cache(async (): Promise<User> => {
    await verifySession()
    return (await getOptionalUser())!
})
