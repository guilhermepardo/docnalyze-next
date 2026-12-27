import type { FileOrigin } from '@/lib/file-links'

/** The page's filters, kept in its URL: /recent?ownership=own */
export type RecentFilters = {
    myFiles: boolean
    sharedWithMe: boolean
}

export function parseFilters({ ownership }: Record<string, string | string[] | undefined>): RecentFilters {
    return {
        myFiles: ownership !== 'shared' && ownership !== 'none',
        sharedWithMe: ownership !== 'own' && ownership !== 'none',
    }
}

export function filtersHref({ myFiles, sharedWithMe }: RecentFilters): FileOrigin {
    if (myFiles && sharedWithMe) return '/recent'
    return `/recent?ownership=${myFiles ? 'own' : sharedWithMe ? 'shared' : 'none'}`
}
