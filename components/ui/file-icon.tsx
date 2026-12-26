import type { FileType } from '@/lib/file-types'

const ICONS: Record<FileType, { color: string, fold: string, label: string, fontSize: number }> = {
    pdf: { color: '#d93025', fold: '#f6aea9', label: 'PDF', fontSize: 6.5 },
    word: { color: '#185abd', fold: '#a3bdf0', label: 'W', fontSize: 9 },
    excel: { color: '#107c41', fold: '#9fd5b5', label: 'X', fontSize: 9 },
}

/** A page in the type's colour with its label. */
export default function FileIcon({ type }: { type: FileType }) {
    const { color, fold, label, fontSize } = ICONS[type]

    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px] shrink-0">
            <path fill={color} d="M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
            <path fill={fold} d="M14 2v6h6z" />
            <text x="12" y="18.5" textAnchor="middle" fontSize={fontSize} fontWeight="700" fill="#fff" fontFamily="Arial, sans-serif">
                {label}
            </text>
        </svg>
    )
}
