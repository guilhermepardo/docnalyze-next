import type { ReactNode } from 'react'

export const ROW_CLASS = 'border-b border-border last:border-b-0 *:truncate *:px-3 *:py-2.5'

// Drawn as a shadow: the border of a sticky cell would scroll away with the rows.
const HEADER_CLASS = 'sticky top-0 z-1 bg-background px-3 py-2.5 font-semibold text-heading shadow-[inset_0_-1px_var(--border)]'

/**
 * The table around the rows, which scroll under its header. Shared with the skeleton, so nothing
 * moves once the files load.
 */
export default function TableFrame({ children }: { children: ReactNode }) {
    return (
        <div className="min-h-0 overflow-y-auto border-y border-border">
            <table className="w-full table-fixed text-left">
                <thead>
                    <tr>
                        <th scope="col" className={`${HEADER_CLASS} w-1/2`}>Name</th>
                        <th scope="col" className={`${HEADER_CLASS} w-1/5`}>Owner</th>
                        <th scope="col" className={HEADER_CLASS}>Last activity</th>
                    </tr>
                </thead>
                <tbody>{children}</tbody>
            </table>
        </div>
    )
}
