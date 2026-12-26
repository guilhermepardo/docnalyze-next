import Link from 'next/link'
import { Suspense } from 'react'
import Skeleton from '@/components/ui/skeleton'
import { verifySession } from '@/lib/dal'
import PdfViewer from './_components/pdf-viewer'

export default function ViewFile({ params, searchParams }: PageProps<'/documents/[fileId]/view'>) {
    return (
        <main className="flex h-full min-h-96 flex-col py-4">
            <Suspense fallback={<><Skeleton className="mb-4 h-8 w-72 max-w-full" /><Skeleton className="min-h-0 flex-1" /></>}>
                <OpenedFile params={params} searchParams={searchParams} />
            </Suspense>
        </main>
    )
}

async function OpenedFile({ params, searchParams }: PageProps<'/documents/[fileId]/view'>) {
    await verifySession()

    const [{ fileId }, { name }] = await Promise.all([params, searchParams])
    // Passed by the page that links here: the API has no endpoint to look a file up by its ID.
    const fileName = typeof name === 'string' && name ? name : 'Document'

    return (
        <>
            <div className="mb-4 flex min-w-0 items-center gap-4">
                <Link href="/recent" className="shrink-0 text-accent hover:underline">&larr; Recent Files</Link>
                <h1 title={fileName} className="truncate text-xl text-heading">{fileName}</h1>
            </div>
            {/* The key starts over, without the last file's error, when another file is opened. */}
            <PdfViewer key={fileId} fileId={fileId} fileName={fileName} />
        </>
    )
}
