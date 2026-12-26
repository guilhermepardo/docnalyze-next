'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useState } from 'react'
import ContextMenu from '@/components/ui/context-menu'
import FileIcon from '@/components/ui/file-icon'
import { viewFileHref } from '@/lib/file-links'
import LocalDateTime from './local-date-time'
import TableFrame, { ROW_CLASS } from './table-frame'

export type RecentRow = {
    id: string
    name: string
    /** Null for the user's own files. */
    owner: string | null
    /** ISO 8601. */
    activityAt: string
    /** What happened then, e.g. "Shared with you by Jane Doe". */
    activity: string
}

const NAME_CLASS = 'inline-flex max-w-full cursor-pointer items-center gap-1.5 text-left align-middle hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

export default function RecentTable({ rows }: { rows: RecentRow[] }) {
    const router = useRouter()
    const [menu, setMenu] = useState<{ row: RecentRow, x: number, y: number } | null>(null)
    const closeMenu = useCallback(() => setMenu(null), [])

    function view({ id, name }: RecentRow) {
        router.push(viewFileHref(id, name))
    }

    return (
        <>
            <TableFrame>
                {rows.map((row) => {
                    const { id, name, owner, activityAt, activity } = row
                    return (
                        <tr
                            key={id}
                            onDoubleClick={() => view(row)}
                            onContextMenu={(e) => { e.preventDefault(); setMenu({ row, x: e.clientX, y: e.clientY }) }}
                            className={`${ROW_CLASS} hover:bg-background-soft`}
                        >
                            <td>
                                <Link href={viewFileHref(id, name)} title={name} className={NAME_CLASS}>
                                    <FileIcon />
                                    <span className="truncate">{name}</span>
                                </Link>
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

            {menu && (
                <ContextMenu
                    x={menu.x}
                    y={menu.y}
                    label={menu.row.name}
                    items={[{ label: 'View File', onSelect: () => view(menu.row) }]}
                    onClose={closeMenu}
                />
            )}
        </>
    )
}
