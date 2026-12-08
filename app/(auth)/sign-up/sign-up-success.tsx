'use client';

import AuthOptionLink from "@/components/ui/auth/auth-option-link";
import { startTransition, useActionState } from "react";
import { resendVerificationMail } from "../actions";
import AuthTitle from "@/components/ui/auth/auth-title";


export default function SignUpSuccess({ email }: { email: string }) {

    const [state, resendAction, resending] = useActionState(resendVerificationMail, undefined);

    return (
        <div className="grid auto-rows-auto gap-[10px]">

            <AuthTitle title="Check your email"/>

            <p role="status" className="border-l-3 border-info bg-info/8 px-4 py-3">
                We sent a verification link to <strong>{email}</strong>. Open it to activate your account, then sign in.
            </p>

            <p>
                Didn&apos;t get it?{' '}
                <button
                    type="button"
                    onClick={() => startTransition(() => resendAction(email))}
                    disabled={resending}
                    className="cursor-pointer p-0 underline disabled:cursor-not-allowed"
                >
                    {resending ? 'Sending…' : 'Send it again'}
                </button>
            </p>

            {state?.ok && state.message && (
                <p role="status">We sent a new verification link to {email}</p>
            )}
            {!state?.ok && state?.message && (
                <p role="alert" className="text-danger">{state.message}</p>
            )}

            <AuthOptionLink text="" linkText="Go to sign in" href="/sign-in" />
        </div>
    )

}
