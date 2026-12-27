import type { ReactNode } from 'react'

export type Column = {
    label: string
    /** A width class; the columns without one share what is left. */
    width?: string
}

export const ROW_CLASS = 'border-b border-border last:border-b-0 *:truncate *:px-3 *:py-2.5'

// Drawn as a shadow: the border of a sticky cell would scroll away with the rows.
const HEADER_CLASS = 'sticky top-0 z-1 bg-background px-3 py-2.5 font-semibold text-heading shadow-[inset_0_-1px_var(--border)]'

/**
 * The table around the rows, which scroll under its header. Shared by lists and their skeletons, so
 * nothing moves once the rows load.
 */
export default function TableFrame({ columns, children }: { columns: Column[], children: ReactNode }) {
    return (
        <div className="min-h-0 overflow-y-auto border-y border-border">
            <table className="w-full table-fixed text-left">
                <thead>
                    <tr>
                        {columns.map(({ label, width = '' }) => (
                            <th key={label} scope="col" className={`${HEADER_CLASS} ${width}`}>{label}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>{children}</tbody>
            </table>
        </div>
    )
}
