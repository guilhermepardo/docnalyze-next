export default function FolderIcon({ open }: { open: boolean }) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px] shrink-0 fill-[#e8a317]">
            {open ? (
                <>
                    <path d="M2 6a2 2 0 0 1 2-2h6l2 2h8a2 2 0 0 1 2 2v1H6.5a2 2 0 0 0-1.9 1.4L2 18.5V6z" />
                    <path d="M5.6 11.4A2 2 0 0 1 7.5 10H22.6a1 1 0 0 1 .95 1.3l-2.6 7.3A2 2 0 0 1 19.1 20H3.4a1 1 0 0 1-.95-1.3l3.15-7.3z" />
                </>
            ) : (
                <path d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2z" />
            )}
        </svg>
    )
}
