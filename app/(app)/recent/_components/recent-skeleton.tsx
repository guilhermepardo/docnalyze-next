import Skeleton from '@/components/ui/skeleton'
import TableFrame, { ROW_CLASS } from '@/components/ui/table-frame'
import { RECENT_COLUMNS } from './recent-columns'

const NAME_WIDTHS = ['w-3/5', 'w-2/5', 'w-1/2', 'w-3/4', 'w-1/3', 'w-3/5']

/** Stands in for the checkboxes while the URL's filters are read. */
export function FiltersSkeleton() {
    return (
        <div aria-hidden="true" className="mb-4 flex min-h-11 items-center gap-x-6">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-32" />
        </div>
    )
}

export function TableSkeleton() {
    return (
        <>
            <p role="status" className="sr-only">Loading recent files…</p>
            <div aria-hidden="true" className="flex min-h-0 flex-col">
                <TableFrame columns={RECENT_COLUMNS}>
                    {NAME_WIDTHS.map((width, i) => (
                        <tr key={i} className={ROW_CLASS}>
                            <td>
                                <span className="flex h-6 items-center gap-1.5">
                                    <Skeleton className="h-4 w-[18px] shrink-0" />
                                    <Skeleton className={`h-4 ${width}`} />
                                </span>
                            </td>
                            <td><Skeleton className="h-4 w-1/2" /></td>
                            <td><Skeleton className="h-4 w-4/5" /></td>
                        </tr>
                    ))}
                </TableFrame>
            </div>
        </>
    )
}
