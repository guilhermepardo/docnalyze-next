import 'server-only'
import { ApiError } from './api'
import { verifySession } from './dal'

/** What a Server Action answers. Errors are returned, not thrown: Next.js hides the message of a thrown one in production. */
export type Result<T> = { ok: true; data: T } | { ok: false; message: string }

/** Runs an API call for a signed-in user. `messages` replaces the API's own message for a status. */
export async function attempt<T>(run: () => Promise<T>, messages: Record<number, string> = {}): Promise<Result<T>> {
    await verifySession()
    try {
        return { ok: true, data: await run() }
    } catch (e) {
        if (!(e instanceof ApiError)) throw e
        const validationError = Object.values(e.body.errors ?? {})[0]?.[0]
        return { ok: false, message: messages[e.status] ?? validationError ?? e.message }
    }
}
