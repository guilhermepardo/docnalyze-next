import type { TrackedUpload } from '@/lib/uploads'

type Item = {
    id: string
    name: string
    /** ISO 8601. */
    createdAt: string
    /** The latest thing that happened, e.g. "Opened by Jane Doe"; null when nothing has yet. */
    activity: { at: string, text: string } | null
}

export type FolderRow = Item & {
    kind: 'folder'
    /** Relative to the user's root folder, e.g. "invoices/2026". */
    path: string
}

export type FileRow = Item & {
    kind: 'file'
    /** Matches `TrackedUpload.id` for a file uploaded in this tab. */
    uploadId: string
}

export type DocumentRow = FolderRow | FileRow

/** The rows directly inside each loaded folder, by the folder's ID. */
export type Tree = Record<string, DocumentRow[]>

/** Stands for the user's root folder, which has no ID, in a {@link Tree}. */
export const ROOT_ID = ''

/** A line of the table. `depth` is 0 in the root folder; `parent` is null there. */
export type TreeLine = { depth: number, parent: FolderRow | null } & (
    | { type: 'folder', row: FolderRow, open: boolean }
    | { type: 'file', row: FileRow, upload?: TrackedUpload }
    /** A file on its way: the API has not listed it yet. */
    | { type: 'upload', upload: TrackedUpload }
    /** In place of an open folder's contents, until they are loaded. */
    | { type: 'loading' }
    /** In place of an open folder's contents. */
    | { type: 'note', text: string }
)

type TreeState = {
    tree: Tree
    openIds: ReadonlySet<string>
    settledUploadIds: ReadonlySet<string>
}

/** The lines on screen, from top to bottom: each open folder is followed by its contents. */
export function toLines({ tree, openIds, settledUploadIds }: TreeState, uploads: TrackedUpload[]): TreeLine[] {
    const uploadsById = new Map(uploads.map((upload) => [upload.id, upload]))

    function linesIn(parent: FolderRow | null, depth: number): TreeLine[] {
        const rows = tree[parent?.id ?? ROOT_ID]
        if (!rows) return [{ type: 'loading', parent, depth }]

        const listed = new Set(rows.map((row) => row.kind === 'file' && row.uploadId))
        const pending = uploads.filter(({ id, folder }) =>
            folder === parent?.path && !listed.has(id) && !settledUploadIds.has(id))

        const lines = [
            ...rows.flatMap((row): TreeLine[] => {
                if (row.kind === 'file') {
                    return [{ type: 'file', row, upload: uploadsById.get(row.uploadId), parent, depth }]
                }
                const open = openIds.has(row.id)
                return [{ type: 'folder', row, open, parent, depth }, ...(open ? linesIn(row, depth + 1) : [])]
            }),
            ...pending.map((upload): TreeLine => ({ type: 'upload', upload, parent, depth })),
        ]
        if (parent && lines.length === 0) return [{ type: 'note', text: 'This folder is empty.', parent, depth }]
        return lines
    }

    return linesIn(null, 0)
}
