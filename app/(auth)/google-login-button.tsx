'use client';

import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useState, useTransition } from "react";
import { signInWithGoogle } from "./actions";

export default function GoogleLoginButton({ mode }: { mode: 'signin' | 'signup' }) {

    const [error, setError] = useState<string>()
    const [pending, startTransition] = useTransition()

    const loginText = mode == 'signin' ? 'signin_with' : 'signup_with';

    return (
        <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!}>
            <div aria-busy={pending} className={`min-h-11 ${pending ? 'pointer-events-none opacity-60' : ''}`}>
                <GoogleLogin
                    context={mode}
                    text={loginText}
                    theme="outline"
                    size="large"
                    shape="rectangular"
                    logo_alignment="center"
                    width={352}
                    onSuccess={({ credential }) => {
                        if (!credential) return setError('Google did not return a credential.')
                        setError(undefined)
                        startTransition(async () => {
                            const state = await signInWithGoogle(credential)
                            if (state?.message) setError(state.message)
                        })
                    }}
                    onError={() => setError('Google sign-in failed.')}
                />
            </div>
            {pending && <p role="status">Signing in with Google…</p>}
            {error && <p role="alert" className="text-danger">{error}</p>}
        </GoogleOAuthProvider>
    )
}
