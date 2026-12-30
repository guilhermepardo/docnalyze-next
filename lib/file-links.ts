/** The pages that link to files, by path, and what the link back to each is called. */
const ORIGINS = {
    '/documents': 'Documents',
    '/recent': 'Recent Files',
    '/upload': 'Upload',
}

type OriginPath = keyof typeof ORIGINS

/** `parent_id` is the comment it replies to; null for a main comment. */
type LinkedComment = { id: string, parent_id: string | null }

/** One of those pages, with its query string if it has one, so that going back keeps its filters. */
export type FileOrigin = OriginPath | `${OriginPath}?${string}`

/**
 * The page that shows a file. It takes the name from here: the API cannot look a file up by its ID.
 * `from` is the page that links to it, which its back link returns to. With a `comment` or reply, the page
 * scrolls to it.
 */
export function viewFileHref(id: string, name: string, from: FileOrigin, comment?: LinkedComment): string {
    const href = `/documents/${id}/view?name=${encodeURIComponent(name)}&from=${encodeURIComponent(from)}`
    if (!comment) return href
    return `${href}&comment=${encodeURIComponent(comment.id)}${comment.parent_id ? `&parent=${encodeURIComponent(comment.parent_id)}` : ''}`
}

/** Whether a path is that of the page that shows a file. */
export function isFileViewPath(pathname: string): boolean {
    return /^\/documents\/[^/]+\/view$/.test(pathname)
}

/** The comment a file's URL leads to, if any. */
export function linkedComment(params: URLSearchParams): LinkedComment | null {
    const id = params.get('comment')
    return id ? { id, parent_id: params.get('parent') } : null
}

/** The same URL once that comment was shown, so that following the link again shows it again. */
export function withoutLinkedComment(url: string): string {
    const next = new URL(url)
    next.searchParams.delete('comment')
    next.searchParams.delete('parent')
    return next.pathname + next.search
}

/**
 * Where a file's back link goes, from the `from` in its URL. Anyone can write that URL, so anything other than
 * the pages above, such as another site, leads to Documents.
 */
export function backLink(from: unknown): { href: FileOrigin, label: string } {
    if (typeof from === 'string') {
        const path = from.split('?', 1)[0]
        if (Object.hasOwn(ORIGINS, path)) return { href: from as FileOrigin, label: ORIGINS[path as OriginPath] }
    }
    return { href: '/documents', label: ORIGINS['/documents'] }
}
