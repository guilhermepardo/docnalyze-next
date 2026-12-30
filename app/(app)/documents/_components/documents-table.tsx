'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type DragEvent, Fragment, type MouseEvent, startTransition, useCallback, useLayoutEffect, useOptimistic, useState } from 'react'
import { useShareFile } from '@/components/share-file/share-file-provider'
import ContextMenu from '@/components/ui/context-menu'
import FileIcon from '@/components/ui/file-icon'
import FolderIcon from '@/components/ui/folder-icon'
import LocalDateTime from '@/components/ui/local-date-time'
import TableFrame, { ROW_CLASS } from '@/components/ui/table-frame'
import UploadStatus from '@/components/ui/upload-status'
import { viewFileHref } from '@/lib/file-links'
import type { TrackedUpload } from '@/lib/uploads'
import type { DocumentRow, FileRow, FolderRow, TreeLine } from '../rows'
import { DOCUMENTS_COLUMNS } from './documents-columns'
import { DocumentCellsSkeleton } from './documents-skeleton'

type DocumentsTableProps = {
    lines: TreeLine[]
    canMove: boolean
    canUpload: boolean
    onToggle: (folder: FolderRow, open: boolean) => void
    /** `destination` is null for the root folder. */
    onMove: (row: DocumentRow, destination: FolderRow | null) => void
    onUpload: (folder: FolderRow) => void
    onFolderAction: (action: 'create' | 'rename' | 'delete', folder: FolderRow) => void
    onForgetUpload: (uploadId: string) => void
}

type MenuItem = { label: string, onSelect: () => void }

/** An item being dragged, and the folder it was in. */
type Dragged = { row: DocumentRow, parent: FolderRow | null }

/** The folder an item would be dropped in; null for the root folder, undefined when it cannot be dropped. */
type Destination = FolderRow | null | undefined

const NAME_CLASS = 'inline-flex min-w-0 cursor-pointer items-center gap-1.5 text-left hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

export default function DocumentsTable({
    lines, canMove, canUpload, onToggle, onMove, onUpload, onFolderAction, onForgetUpload,
}: DocumentsTableProps) {
    const router = useRouter()
    const { shareFile, sharingId } = useShareFile()
    // Set until the file's page is on screen.
    const [viewingId, setViewingId] = useOptimistic<string | null>(null)

    const [menu, setMenu] = useState<{ id: string, name: string, items: MenuItem[], x: number, y: number } | null>(null)
    const closeMenu = useCallback(() => setMenu(null), [])

    const [dragged, setDragged] = useState<Dragged | null>(null)
    const [destination, setDestination] = useState<Destination>()

    function endDrag() {
        setDragged(null)
        setDestination(undefined)
    }

    // Next.js hides visited pages rather than unmounting them: going back must not find these open.
    useLayoutEffect(() => () => {
        setMenu(null)
        setDragged(null)
        setDestination(undefined)
    }, [])

    function view({ id, name }: FileRow) {
        startTransition(() => {
            setViewingId(id)
            router.push(viewFileHref(id, name, '/documents'))
        })
    }

    function menuItems(line: TreeLine): MenuItem[] {
        if (line.type === 'file') {
            return [
                { label: 'View File', onSelect: () => view(line.row) },
                // Everything listed here is the user's own, so they can share it.
                { label: 'Share File', onSelect: () => shareFile(line.row) },
            ]
        }
        if (line.type === 'folder') {
            return [
                ...(canUpload ? [{ label: 'Upload File', onSelect: () => onUpload(line.row) }] : []),
                { label: 'Create Folder', onSelect: () => onFolderAction('create', line.row) },
                { label: 'Rename Folder', onSelect: () => onFolderAction('rename', line.row) },
                { label: 'Delete Folder', onSelect: () => onFolderAction('delete', line.row) },
            ]
        }
        if (line.type === 'upload' && isRefused(line.upload)) {
            return [{ label: 'Remove from List', onSelect: () => onForgetUpload(line.upload.id) }]
        }
        return []
    }

    function openMenu(e: MouseEvent, line: TreeLine) {
        const items = menuItems(line)
        if (items.length === 0) return
        e.preventDefault()
        setMenu({ id: lineId(line), name: lineName(line), items, x: e.clientX, y: e.clientY })
    }

    /** Into the folder under the pointer, or next to the file under it. Anywhere else is the root folder. */
    function destinationOf(e: DragEvent, { row, parent }: Dragged): Destination {
        const index = (e.target as Element).closest('tr')?.dataset.line
        const line = index === undefined ? undefined : lines[Number(index)]
        const target = !line ? null : line.type === 'folder' ? line.row : line.parent

        if ((target?.id ?? null) === (parent?.id ?? null)) return undefined // Already there.
        const intoItself = row.kind === 'folder' && target && `${target.path}/`.startsWith(`${row.path}/`)
        return intoItself ? undefined : target
    }

    function dragOver(e: DragEvent) {
        if (!dragged) return // Not one of the rows: a file from the user's computer, for example.
        const target = destinationOf(e, dragged)
        setDestination(target)
        if (target === undefined) return
        e.preventDefault() // Allows the drop.
        e.dataTransfer.dropEffect = 'move'
    }

    function drop(e: DragEvent) {
        if (!dragged) return
        e.preventDefault()
        const target = destinationOf(e, dragged)
        endDrag()
        if (target !== undefined) onMove(dragged.row, target)
    }

    function rowClass(line: TreeLine): string {
        const id = lineId(line)
        // The row its menu, or the option chosen in it, is about; or the folder being dropped into.
        const isActive = id === menu?.id || id === sharingId || id === viewingId || (destination && id === destination.id)
        const isDragged = id === dragged?.row.id
        return `${ROW_CLASS} ${isActive ? 'bg-sidebar-hover' : 'hover:bg-background-soft'} ${isDragged ? 'opacity-50' : ''}`
    }

    return (
        <>
            {/* Takes the space left below the rows too: dropping there moves to the root folder. */}
            <div
                onDragOver={dragOver}
                onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDestination(undefined)
                }}
                onDrop={drop}
                className={`flex min-h-0 flex-1 flex-col ${dragged && destination === null ? '[&_th]:bg-sidebar-hover' : ''}`}
            >
                <TableFrame columns={DOCUMENTS_COLUMNS}>
                    {lines.map((line, index) => {
                        if (line.type === 'loading') {
                            return (
                                <Fragment key={`loading:${line.parent?.id}`}>
                                    {['w-2/5', 'w-1/2'].map((width) => (
                                        <tr key={width} data-line={index} aria-hidden="true" className={ROW_CLASS}>
                                            <DocumentCellsSkeleton nameWidth={width} depth={line.depth} />
                                        </tr>
                                    ))}
                                </Fragment>
                            )
                        }
                        if (line.type === 'note') {
                            return (
                                <tr key={`note:${line.parent?.id}`} data-line={index} className={ROW_CLASS}>
                                    <td colSpan={DOCUMENTS_COLUMNS.length}>
                                        <Indented depth={line.depth}><span className="opacity-75">{line.text}</span></Indented>
                                    </td>
                                </tr>
                            )
                        }
                        if (line.type === 'upload') {
                            const { upload } = line
                            return (
                                <tr key={upload.id} data-line={index} onContextMenu={(e) => openMenu(e, line)} className={rowClass(line)}>
                                    <td>
                                        <Indented depth={line.depth}>
                                            <FileIcon />
                                            <span title={upload.name} className="truncate opacity-75">{upload.name}</span>
                                            <UploadStatus status={upload.status} />
                                        </Indented>
                                    </td>
                                    <td colSpan={2} title={upload.reason} className={isRefused(upload) ? 'text-danger' : 'opacity-75'}>
                                        {upload.reason ?? (upload.stalled && upload.status === 'processing' && 'Taking longer than usual: it will show here once ready.')}
                                    </td>
                                </tr>
                            )
                        }

                        const { row, parent } = line
                        return (
                            <tr
                                key={row.id}
                                data-line={index}
                                draggable={canMove}
                                onDragStart={(e) => {
                                    e.dataTransfer.effectAllowed = 'move'
                                    e.dataTransfer.setData('text/plain', row.name) // Firefox needs some data to start.
                                    setDragged({ row, parent })
                                }}
                                onDragEnd={endDrag}
                                onDoubleClick={line.type === 'file' ? () => view(line.row) : undefined}
                                onContextMenu={(e) => openMenu(e, line)}
                                className={rowClass(line)}
                            >
                                <td>
                                    <Indented depth={line.depth}>
                                        {line.type === 'folder' ? (
                                            <button
                                                type="button"
                                                title={row.name}
                                                aria-expanded={line.open}
                                                onClick={() => onToggle(line.row, !line.open)}
                                                className={NAME_CLASS}
                                            >
                                                <FolderIcon open={line.open} />
                                                <span className="truncate">{row.name}</span>
                                            </button>
                                        ) : (
                                            // Not draggable itself, so that dragging it drags its row.
                                            <Link href={viewFileHref(row.id, row.name, '/documents')} title={row.name} draggable={false} className={NAME_CLASS}>
                                                <FileIcon />
                                                <span className="truncate">{row.name}</span>
                                            </Link>
                                        )}
                                        {line.type === 'file' && line.upload && <UploadStatus status="processed" />}
                                    </Indented>
                                </td>
                                <td><LocalDateTime iso={row.createdAt} /></td>
                                <td title={row.activity?.text}>
                                    {row.activity ? (
                                        <>
                                            <LocalDateTime iso={row.activity.at} />
                                            <span className="ml-2 opacity-75">{row.activity.text}</span>
                                        </>
                                    ) : <span className="opacity-75">—</span>}
                                </td>
                            </tr>
                        )
                    })}
                </TableFrame>
            </div>
            <p role="status" className="sr-only">{lines.some(({ type }) => type === 'loading') && 'Loading the folder…'}</p>

            {dragged && (
                <p className="pointer-events-none fixed bottom-6 left-1/2 z-10 max-w-[90vw] -translate-x-1/2 truncate rounded-md border border-border bg-background px-4 py-2 shadow-lg">
                    {destination === undefined
                        ? 'Drop on a folder, or on the table header for the root folder'
                        : `Move "${dragged.row.name}" to ${destination ? `"${destination.name}"` : 'My files (root folder)'}`}
                </p>
            )}

            {menu && <ContextMenu x={menu.x} y={menu.y} label={menu.name} items={menu.items} onClose={closeMenu} />}
        </>
    )
}

function Indented({ depth, children }: { depth: number, children: React.ReactNode }) {
    return <span style={{ paddingLeft: `${depth * 1.5}rem` }} className="flex min-w-0 items-center gap-1.5">{children}</span>
}

/** Whether the upload is over without the file being kept. */
function isRefused({ status }: TrackedUpload): boolean {
    return status === 'rejected' || status === 'failed'
}

function lineId(line: TreeLine): string {
    if (line.type === 'upload') return line.upload.id
    return 'row' in line ? line.row.id : ''
}

function lineName(line: TreeLine): string {
    if (line.type === 'upload') return line.upload.name
    return 'row' in line ? line.row.name : ''
}
