'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { startTransition, useCallback, useOptimistic, useState } from 'react'
import { useShareFile } from '@/components/share-file/share-file-provider'
import ContextMenu from '@/components/ui/context-menu'
import FileIcon from '@/components/ui/file-icon'
import LocalDateTime from '@/components/ui/local-date-time'
import TableFrame, { ROW_CLASS } from '@/components/ui/table-frame'
import { type FileOrigin, viewFileHref } from '@/lib/file-links'
import { RECENT_COLUMNS } from './recent-columns'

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

/** `from` is this page with its current filters, for the files' back links. */
export default function RecentTable({ rows, from }: { rows: RecentRow[], from: FileOrigin }) {
    const router = useRouter()
    const [menu, setMenu] = useState<{ row: RecentRow, x: number, y: number } | null>(null)
    const closeMenu = useCallback(() => setMenu(null), [])
    const { shareFile, sharingId } = useShareFile()
    // Set until the file's page is on screen.
    const [viewingId, setViewingId] = useOptimistic<string | null>(null)

    function view({ id, name }: RecentRow) {
        startTransition(() => {
            setViewingId(id)
            router.push(viewFileHref(id, name, from))
        })
    }

    return (
        <>
            <TableFrame columns={RECENT_COLUMNS}>
                {rows.map((row) => {
                    const { id, name, owner, activityAt, activity } = row
                    // The row its menu, or the option chosen in it, is about.
                    const isActive = id === menu?.row.id || id === sharingId || id === viewingId
                    return (
                        <tr
                            key={id}
                            onDoubleClick={() => view(row)}
                            onContextMenu={(e) => { e.preventDefault(); setMenu({ row, x: e.clientX, y: e.clientY }) }}
                            className={`${ROW_CLASS} ${isActive ? 'bg-sidebar-hover' : 'hover:bg-background-soft'}`}
                        >
                            <td>
                                <Link href={viewFileHref(id, name, from)} title={name} className={NAME_CLASS}>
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
                    items={[
                        { label: 'View File', onSelect: () => view(menu.row) },
                        // Only a file's owner can share it.
                        ...(menu.row.owner === null ? [{ label: 'Share File', onSelect: () => shareFile(menu.row) }] : []),
                    ]}
                    onClose={closeMenu}
                />
            )}
        </>
    )
}
