import type { ComponentProps } from 'react'

const VARIANTS = {
    primary: 'bg-primary text-primary-foreground hover:not-disabled:bg-primary-hover',
    secondary: 'border border-field-border text-foreground hover:not-disabled:bg-background-mute',
    danger: 'border border-danger text-danger hover:not-disabled:bg-danger-ring',
}

const SIZES = {
    md: 'h-11 px-5 text-base',
    sm: 'h-8 px-3 text-sm',
}

type ButtonProps = ComponentProps<'button'> & { variant?: keyof typeof VARIANTS, size?: keyof typeof SIZES }

export default function Button({ variant = 'primary', size = 'md', ...props }: ButtonProps) {
    return (
        <button
            type="button"
            {...props}
            className={`inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-md font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-ring disabled:cursor-not-allowed disabled:opacity-60 ${SIZES[size]} ${VARIANTS[variant]}`}
        />
    )
}
