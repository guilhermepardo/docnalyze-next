import { Suspense } from 'react'
import ShareFileProvider from '@/components/share-file/share-file-provider'
import RecentFilesFilters from './_components/recent-filters'
import RecentList from './_components/recent-list'
import { FiltersSkeleton, TableSkeleton } from './_components/recent-skeleton'
import RefreshRecent from './_components/refresh-recent'
import { parseFilters } from './filters'

export default function Recent({ searchParams }: PageProps<'/recent'>) {
    return (
        // Only the table scrolls. On very short screens the page does too, rather than squeezing the table away.
        <main className="flex h-full min-h-96 flex-col py-8">
            <h1 className="mb-4 text-[2em] text-heading">Recent Files</h1>

            <ShareFileProvider>
                <Suspense fallback={<><FiltersSkeleton /><TableSkeleton /></>}>
                    <FilteredFiles searchParams={searchParams} />
                </Suspense>
            </ShareFileProvider>

            <RefreshRecent />
        </main>
    )
}

async function FilteredFiles({ searchParams }: Pick<PageProps<'/recent'>, 'searchParams'>) {
    const filters = parseFilters(await searchParams)

    return (
        <>
            <RecentFilesFilters filters={filters} />
            <Suspense fallback={<TableSkeleton />}>
                <RecentList filters={filters} />
            </Suspense>
        </>
    )
}
