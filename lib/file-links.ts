/** The pages that link to files, by path, and what the link back to each is called. */
const ORIGINS = {
    '/documents': 'Documents',
    '/recent': 'Recent Files',
    '/upload': 'Upload',
}

type OriginPath = keyof typeof ORIGINS

/** One of those pages, with its query string if it has one, so that going back keeps its filters. */
export type FileOrigin = OriginPath | `${OriginPath}?${string}`

/**
 * The page that shows a file. It takes the name from here: the API cannot look a file up by its ID.
 * `from` is the page that links to it, which its back link returns to.
 */
export function viewFileHref(id: string, name: string, from: FileOrigin): string {
    return `/documents/${id}/view?name=${encodeURIComponent(name)}&from=${encodeURIComponent(from)}`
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
