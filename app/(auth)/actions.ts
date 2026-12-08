'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { api, ApiError } from '@/lib/api'

export type User = {
    id: string
    first_name: string
    last_name: string
    email: string
    email_verified_at: string | null
    created_at: string
    updated_at: string
}

type TokenResponse = {
    access_token: string
    token_type: 'bearer'
    expires_in: number // seconds
    user: User
}

export type AuthState =
    | {
          ok?: boolean
          message?: string
          errors?: Record<string, string[]>
          email?: string
      }
    | undefined

async function saveToken({ access_token, expires_in }: TokenResponse) {
    (await cookies()).set('token', access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: expires_in,
    })
}

function toState(e: unknown, email?: string): AuthState {
    if (e instanceof ApiError) {
        return { message: e.body.message, errors: e.body.errors, email }
    }
    throw e
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const email = String(formData.get('email') ?? '')

    try {
        await saveToken(await api.post<TokenResponse>('/auth/login', {
            email,
            password: formData.get('password'),
        }))
    } catch (e) {
        return toState(e, email)
    }

    redirect('/')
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
        await saveToken(await api.post<TokenResponse>('/auth/google', { id_token: credential }))
    } catch (e) {
        return toState(e)
    }

    redirect('/')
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