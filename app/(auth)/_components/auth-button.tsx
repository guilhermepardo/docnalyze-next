export default function AuthButton({ text, allowClick }: { text: string, allowClick: boolean }) {

    return (
        <button
            type="submit"
            disabled={!allowClick}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary px-5 text-base font-semibold text-primary-foreground transition-[background-color,box-shadow] duration-150 hover:not-disabled:bg-primary-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-ring disabled:cursor-not-allowed disabled:opacity-60"
        >
            {text}
        </button>
    )

}
