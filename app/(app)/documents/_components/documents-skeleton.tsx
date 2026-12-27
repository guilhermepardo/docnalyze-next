import Skeleton from '@/components/ui/skeleton'
import TableFrame, { ROW_CLASS } from '@/components/ui/table-frame'
import { DOCUMENTS_COLUMNS } from './documents-columns'

const NAME_WIDTHS = ['w-2/5', 'w-1/3', 'w-1/2', 'w-3/4', 'w-3/5', 'w-2/3']

/** Same layout as the document manager, so nothing moves once the documents load. */
export default function DocumentsSkeleton() {
    return (
        <>
            <p role="status" className="sr-only">Loading documents…</p>
            <div aria-hidden="true" className="flex min-h-0 flex-col">
                <div className="mb-4 flex gap-2">
                    <Skeleton className="h-11 w-40" />
                    <Skeleton className="h-11 w-36" />
                </div>
                <TableFrame columns={DOCUMENTS_COLUMNS}>
                    {NAME_WIDTHS.map((width, i) => (
                        <tr key={i} className={ROW_CLASS}>
                            <td>
                                <span className="flex h-6 items-center gap-1.5">
                                    <Skeleton className="h-4 w-[18px] shrink-0" />
                                    <Skeleton className={`h-4 ${width}`} />
                                </span>
                            </td>
                            <td><Skeleton className="h-4 w-3/5" /></td>
                            <td><Skeleton className="h-4 w-4/5" /></td>
                        </tr>
                    ))}
                </TableFrame>
            </div>
        </>
    )
}
