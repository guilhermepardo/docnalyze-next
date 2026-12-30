'use client';

import { GoogleLogin, GoogleOAuthProvider, useGoogleOAuth } from "@react-oauth/google";
import { useState, useTransition } from "react";
import Skeleton from "@/components/ui/skeleton";
import { signInWithGoogle } from "../actions";

function GoogleButton({ mode, scriptFailed }: { mode: 'signin' | 'signup'; scriptFailed: boolean }) {
    const { scriptLoadedSuccessfully } = useGoogleOAuth();
    const [error, setError] = useState<string>();
    const [pending, startTransition] = useTransition();

    if (scriptFailed) {
        return (
            <p role="alert" className="text-danger">
                Google sign-in could not be loaded. Check your connection or disable any blocker for accounts.google.com, then reload the page.
            </p>
        );
    }

    if (!scriptLoadedSuccessfully)
        return <div role="status" className="min-h-11">
            <span className="sr-only">Loading Google sign-in…</span>
            <Skeleton className="h-10 w-88 max-w-full" />
        </div>;

    const loginText = mode == 'signin' ? 'signin_with' : 'signup_with';

    return (
        <>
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
                        if (!credential) return setError('Google did not return a credential.');
                        setError(undefined);
                        startTransition(async () => {
                            const state = await signInWithGoogle(credential);
                            if (state?.message) setError(state.message);
                        });
                    }}
                    onError={() => setError('Google sign-in failed.')}
                />
            </div>
            {pending && <p role="status">Signing in with Google…</p>}
            {error && <p role="alert" className="text-danger">{error}</p>}
        </>
    );
}

export default function GoogleLoginButton({ mode }: { mode: 'signin' | 'signup' }) {
    const [scriptFailed, setScriptFailed] = useState(false);

    return (
        <GoogleOAuthProvider
            clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!}
            onScriptLoadError={() => setScriptFailed(true)}
        >
            <GoogleButton mode={mode} scriptFailed={scriptFailed} />
        </GoogleOAuthProvider>
    );
}
