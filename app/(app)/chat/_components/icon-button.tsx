type IconButtonProps = {
    label: string
    /** Path of a 24x24 outline icon. */
    icon: string
    /** For a button that turns something on, or picks one of several. */
    pressed?: boolean
    onClick: () => void
    className?: string
}

export default function IconButton({ label, icon, pressed, onClick, className = '' }: IconButtonProps) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={pressed}
            onClick={onClick}
            className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors duration-150 hover:bg-background-mute focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-ring ${pressed ? 'text-accent' : ''} ${className}`}
        >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round">
                <path d={icon} />
            </svg>
        </button>
    )
}
