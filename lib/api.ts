import 'server-only'
import { cookies } from 'next/headers'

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
    { query, body }: { query?: Query; body?: unknown } = {},
): Promise<T> {
    const url = new URL(`${process.env.DOCNALYZE_API_URL}${path}`)
    for (const [key, value] of Object.entries(query ?? {})) {
        if (value !== undefined) url.searchParams.set(key, String(value))
    }

    const token = (await cookies()).get('token')?.value

    const res = await fetch(url, {
        method,
        headers: {
            Accept: 'application/json',
            ...(body !== undefined && { 'Content-Type': 'application/json' }),
            ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    })

    if (res.status === 204) return undefined as T

    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new ApiError(res.status, data)
    return data as T
}

export const api = {
    get:    <T>(path: string, query?: Query) => request<T>('GET', path, { query }),
    delete: <T>(path: string, query?: Query) => request<T>('DELETE', path, { query }),
    post:   <T>(path: string, body?: unknown, query?: Query) => request<T>('POST', path, { body, query }),
    put:    <T>(path: string, body?: unknown, query?: Query) => request<T>('PUT', path, { body, query }),
    patch:  <T>(path: string, body?: unknown, query?: Query) => request<T>('PATCH', path, { body, query }),
}