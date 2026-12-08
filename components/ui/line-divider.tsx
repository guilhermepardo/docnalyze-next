export default function LineDivider({ text }: { text: string }) {

    return (
        <div
            aria-hidden="true"
            className="flex items-center gap-3 opacity-70 before:flex-1 before:border-t before:border-current before:opacity-40 after:flex-1 after:border-t after:border-current after:opacity-40"
        >
            <span>{text}</span>
        </div>
    )

}
