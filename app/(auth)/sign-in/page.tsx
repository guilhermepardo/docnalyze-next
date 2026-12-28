'use client'

import AuthOptionLink from "../_components/auth-option-link";
import AuthButton from "../_components/auth-button";
import AuthInput from "../_components/auth-input";
import AuthTitle from "../_components/auth-title";
import AuthOptions from "../_components/auth-options";

import { ChangeEvent, SubmitEvent, startTransition, useActionState, useState } from "react";

import { signIn } from "../actions";
import GoogleLoginButton from "../_components/google-login-button";

export default function SignIn() {

    const [state, formAction, pending] = useActionState(signIn, undefined);
    const [ allowAction, setAllowAction ] = useState(false);

    const error = Object.values(state?.errors ?? {})[0]?.[0] ?? state?.message;

    const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => formAction(formData));
    }

    const handleChange = (e: ChangeEvent<HTMLFormElement>) => {
        setAllowAction(e.currentTarget.checkValidity());
    };

    return (
        <>
            <AuthTitle title="Sign in"/>

            <form onSubmit={handleSubmit} onChange={handleChange} className="my-6 flex flex-col gap-4">
                <AuthInput id="email" label="Email" name="email" type="email"/>

                <AuthInput id="password" label="Password" name="password" type="password"/>

                <AuthButton text="Sign in" allowClick={allowAction && !pending} />
    
                {error && <p role="alert" className="text-danger">{error}</p>}
            </form>

            <AuthOptions>

                <GoogleLoginButton mode="signin"/>

                <AuthOptionLink text="No account?" linkText="Sign up" href="/sign-up"/>
                <AuthOptionLink text="" linkText="Forgot password?" href="/forgot-password"/>
            </AuthOptions>
        </>
    )

}