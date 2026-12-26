export type FileType = 'pdf' | 'word' | 'excel'

const FILE_TYPES: Record<string, FileType> = {
    pdf: 'pdf',
    doc: 'word',
    docx: 'word',
    xls: 'excel',
    xlsx: 'excel',
}

/** Lower-cased and without the dot. */
function extensionOf(name: string): string | undefined {
    return name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase()
}

/**
 * PDFs have a `format`; Word and Excel files may only have an extension in their public ID. The
 * file name is the last resort. Unknown types count as PDF, the only type uploads allow.
 */
export function fileTypeOf(file: { format: string | null, public_id: string, original_filename: string }): FileType {
    const extension = file.format?.toLowerCase() ?? extensionOf(file.public_id) ?? extensionOf(file.original_filename)
    return FILE_TYPES[extension ?? ''] ?? 'pdf'
}
