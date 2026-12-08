'use client'

import AuthButton from "@/components/ui/auth/auth-button";
import AuthInput from "@/components/ui/auth/auth-input";
import AuthOptionLink from "@/components/ui/auth/auth-option-link";
import AuthOptions from "@/components/ui/auth/auth-options";
import { ChangeEvent, startTransition, SubmitEvent, useActionState, useState } from "react";
import { signUp, resendVerificationMail } from "../actions";
import SignUpSuccess from "./sign-up-success";
import AuthTitle from "@/components/ui/auth/auth-title";
import GoogleLoginButton from "../google-login-button";

export default function SignUp() {

    const [state, formAction, pending] = useActionState(signUp, undefined);
    const [allowAction, setAllowAction] = useState(false);

    const error = state?.ok ? undefined : Object.values(state?.errors ?? {})[0]?.[0] ?? state?.message;

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault()

        const formData = new FormData(e.currentTarget);
        startTransition(() => formAction(formData));

    }

    const handleChange = (e: ChangeEvent<HTMLFormElement>) => { setAllowAction(e.currentTarget.checkValidity()); };

    if (state?.ok)
        return <SignUpSuccess email={state.email!} />;

    return (
        <>
            <AuthTitle title="Sign up"/>

            <form onSubmit={handleSubmit} onChange={handleChange} className="my-6 flex flex-col gap-4">
                <AuthInput id="first_name" label="First name" name="first_name" />
                <AuthInput id="last_name" label="Last name" name="last_name" />
                <AuthInput id="email" label="Email" name="email" type="email" defaultValue={state?.email} />
                <AuthInput id="password" label="Password" name="password" type="password" />
                <AuthInput id="confirm_password" label="Confirm password" name="confirm_password" type="password" />
                <AuthButton text="Sign up" allowClick={allowAction && !pending} />

                {error && <p role="alert" className="text-danger">{error}</p>}
            </form>

            <AuthOptions>

                <GoogleLoginButton mode="signup"/>

                <AuthOptionLink text="Already have an account?" linkText="Sign in" href="/sign-in" />

            </AuthOptions>
        </>
    )

}