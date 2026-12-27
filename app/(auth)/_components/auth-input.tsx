import { ComponentProps } from 'react';

export default function AuthInput({ id, label, name, type = 'text', ...props }: ComponentProps<'input'> & { label: string, type?: 'text' | 'password' | 'email'} ) {
    return (
        <label htmlFor={id} className="flex flex-col gap-[0.4rem] text-sm font-semibold text-heading">
            {label}
            <input
                id={id}
                name={name}
                type={type}
                {...props}
                className="h-11 w-full rounded-md border border-field-border bg-field px-3.5 text-base font-normal text-foreground outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-field-placeholder hover:not-disabled:not-focus:border-field-border-hover focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-accent-ring user-invalid:border-danger user-invalid:focus-visible:border-danger user-invalid:focus-visible:ring-danger-ring disabled:cursor-not-allowed disabled:bg-field-disabled disabled:opacity-70"
                required
            />
        </label>
    )
}
