'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import FileIcon from '@/components/ui/file-icon'
import type { FileType } from '@/lib/file-types'
import LocalDateTime from './local-date-time'
import TableFrame, { ROW_CLASS } from './table-frame'

export type RecentRow = {
    id: string
    name: string
    fileType: FileType
    /** Null for the user's own files. */
    owner: string | null
    /** ISO 8601. */
    activityAt: string
    /** What happened then, e.g. "Shared with you by Jane Doe". */
    activity: string
}

const NAME_CLASS = 'inline-flex max-w-full cursor-pointer items-center gap-1.5 text-left align-middle hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

function fileHref({ id, name }: RecentRow): string {
    return `/documents/${id}?name=${encodeURIComponent(name)}`
}

export default function RecentTable({ rows }: { rows: RecentRow[] }) {
    const router = useRouter()
    const [error, setError] = useState('')

    function refuse({ name }: RecentRow) {
        setError(`"${name}" cannot be opened: Excel files are not supported.`)
    }

    return (
        <>
            {error && <p role="alert" className="mb-4 text-danger wrap-anywhere">{error}</p>}

            <TableFrame>
                {rows.map((row) => {
                    const { id, name, fileType, owner, activityAt, activity } = row
                    const isExcel = fileType === 'excel'
                    const label = <><FileIcon type={fileType} /><span className="truncate">{name}</span></>
                    return (
                        <tr
                            key={id}
                            onDoubleClick={() => isExcel ? refuse(row) : router.push(fileHref(row))}
                            className={`${ROW_CLASS} hover:bg-background-soft`}
                        >
                            <td>
                                {isExcel
                                    ? <button type="button" title={name} onClick={() => refuse(row)} className={NAME_CLASS}>{label}</button>
                                    : <Link href={fileHref(row)} title={name} className={NAME_CLASS}>{label}</Link>}
                            </td>
                            <td title={owner ?? 'You'} className={owner ? 'opacity-75' : undefined}>{owner ?? 'You'}</td>
                            <td title={activity}>
                                <LocalDateTime iso={activityAt} />
                                <span className="ml-2 opacity-75">{activity}</span>
                            </td>
                        </tr>
                    )
                })}
            </TableFrame>
        </>
    )
}
