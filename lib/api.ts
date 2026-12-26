import 'server-only'
import { redirect } from 'next/navigation'
import { getSession } from './session'

type Query = Record<string, string | number | boolean | undefined>

type ApiErrorBody = {
    message?: string
    error?: string                     // e.g. 'email_not_verified'
    errors?: Record<string, string[]>  // Laravel validation errors (422)
}

export class ApiError extends Error {
    constructor(public status: number, public body: ApiErrorBody) {
        super(body.message ?? `API request failed with status ${status}`)
    }
}

async function request<T>(
    method: string,
    path: string,
    { query, body, headers }: { query?: Query; body?: unknown; headers?: Record<string, string> } = {},
): Promise<T> {
    const url = new URL(`${process.env.DOCNALYZE_API_URL}${path}`)
    for (const [key, value] of Object.entries(query ?? {})) {
        if (value !== undefined) url.searchParams.set(key, String(value))
    }

    const token = (await getSession())?.token

    const res = await fetch(url, {
        method,
        headers: {
            ...headers,
            Accept: 'application/json',
            ...(body !== undefined && { 'Content-Type': 'application/json' }),
            ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    })

    // The session looked valid but the API refused its token (revoked, refreshed elsewhere,
    // rotated secret): clear it. Without a token, a 401 is the endpoint's own answer (bad credentials).
    if (res.status === 401 && token) redirect('/session-expired')

    if (res.status === 204) return undefined as T

    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new ApiError(res.status, data)
    return data as T
}

export const api = {
    get:    <T>(path: string, query?: Query) => request<T>('GET', path, { query }),
    delete: <T>(path: string, query?: Query, headers?: Record<string, string>) => request<T>('DELETE', path, { query, headers }),
    post:   <T>(path: string, body?: unknown, query?: Query, headers?: Record<string, string>) => request<T>('POST', path, { body, query, headers }),
    put:    <T>(path: string, body?: unknown, query?: Query) => request<T>('PUT', path, { body, query }),
    patch:  <T>(path: string, body?: unknown, query?: Query, headers?: Record<string, string>) => request<T>('PATCH', path, { body, query, headers }),
}