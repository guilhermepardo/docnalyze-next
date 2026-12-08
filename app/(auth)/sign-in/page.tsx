'use client'

import AuthOptionLink from "@/components/ui/auth/auth-option-link";
import AuthButton from "@/components/ui/auth/auth-button";
import AuthInput from "@/components/ui/auth/auth-input";
import { ChangeEvent, SubmitEvent, startTransition, useActionState, useState } from "react";
import AuthOptions from "@/components/ui/auth/auth-options";

import { signIn } from "../actions";
import AuthTitle from "@/components/ui/auth/auth-title";
import GoogleLoginButton from "../google-login-button";

export default function SignIn() {

    const [state, formAction, pending] = useActionState(signIn, undefined);
    const [ allowAction, setAllowAction ] = useState(false);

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
    
                {state?.message && !state.errors && <p role="alert" className="text-danger">{state.message}</p>}
            </form>

            <AuthOptions>

                <GoogleLoginButton mode="signin"/>

                <AuthOptionLink text="No account?" linkText="Sign up" href="/sign-up"/>
                <AuthOptionLink text="" linkText="Forgot password?" href="/forgot-password"/>
            </AuthOptions>
        </>
    )

}