'use server'

import { redirect, unstable_rethrow } from 'next/navigation'
import { api, ApiError } from '@/lib/api'
import type { User } from '@/lib/dal'
import { createSession, deleteSession, type TokenResponse } from '@/lib/session'

export type AuthState =
    | {
          ok?: boolean
          message?: string
          errors?: Record<string, string[]>
          email?: string
      }
    | undefined

function toState(e: unknown, email?: string): AuthState {
    if (e instanceof ApiError) {
        return { message: e.message, errors: e.body.errors, email }
    }
    unstable_rethrow(e)
    // What fetch throws when the API cannot be reached. Anything else is a fault in this app.
    if (e instanceof TypeError) {
        console.error('Could not reach the API.', e)
        return { message: 'The server could not be reached.', email }
    }
    throw e
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const email = String(formData.get('email') ?? '')

    try {
        await createSession(await api.post<TokenResponse>('/auth/login', {
            email,
            password: formData.get('password'),
        }))
    } catch (e) {
        return toState(e, email)
    }

    redirect('/upload')
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const email = String(formData.get('email') ?? '')

    if (formData.get('password') !== formData.get('confirm_password')) {
        return { errors: { confirm_password: ['Passwords do not match.'] }, email }
    }

    try {
        const data = await api.post<{ message: string; user: User }>('/auth/register', {
            first_name: formData.get('first_name'),
            last_name: formData.get('last_name'),
            email,
            password: formData.get('password'),
        })
        return { ok: true, message: data.message, email: data.user.email }
    } catch (e) {
        return toState(e, email)
    }
}

export async function signInWithGoogle(credential: string): Promise<AuthState> {
    try {
        await createSession(await api.post<TokenResponse>('/auth/google', { id_token: credential }))
    } catch (e) {
        return toState(e)
    }

    redirect('/upload')
}

export async function resendVerificationMail(_prev: AuthState, email: string): Promise<AuthState> {

    try {
        const data =
            await api.post<{ message: string }>('/auth/email/resend', { email });

        return { ok: true, message: data.message };
    } catch (e) {
        return toState(e);
    }

}

export async function signOut(): Promise<void> {
    try {
        // Blacklists the token on the API. A failure (already expired, API down) still signs out locally.
        await api.post('/auth/logout')
    } catch {}

    await deleteSession()
    redirect('/sign-in')
}
