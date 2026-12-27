/** A red page labelled PDF. */
export default function FileIcon() {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px] shrink-0">
            <path fill="#d93025" d="M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
            <path fill="#f6aea9" d="M14 2v6h6z" />
            <text x="12" y="18.5" textAnchor="middle" fontSize={6.5} fontWeight="700" fill="#fff" fontFamily="Arial, sans-serif">
                PDF
            </text>
        </svg>
    )
}
