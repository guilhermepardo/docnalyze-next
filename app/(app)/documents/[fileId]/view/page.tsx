import Link from 'next/link'
import { Suspense } from 'react'
import ShareFileButton from '@/components/share-file/share-file-button'
import ShareFileProvider from '@/components/share-file/share-file-provider'
import Skeleton from '@/components/ui/skeleton'
import ViewerSkeleton from './_components/viewer-skeleton'
import { getComments } from '@/lib/comments'
import { verifySession } from '@/lib/dal'
import { backLink } from '@/lib/file-links'
import { isOwnFile } from '@/lib/shares'
import FileView from './_components/file-view'

export default function ViewFile({ params, searchParams }: PageProps<'/documents/[fileId]/view'>) {
    return (
        // The mark hides the sidebar while the page loads: see sidebar-visibility.tsx.
        <main data-file-view className="flex h-full min-h-96 flex-col py-4">
            <ShareFileProvider>
                <Suspense fallback={<><Skeleton className="mb-4 h-8 w-72 max-w-full" /><ViewerSkeleton className="flex-1" /></>}>
                    <OpenedFile params={params} searchParams={searchParams} />
                </Suspense>
            </ShareFileProvider>
        </main>
    )
}

async function OpenedFile({ params, searchParams }: PageProps<'/documents/[fileId]/view'>) {
    await verifySession()

    const [{ fileId }, { name, from }] = await Promise.all([params, searchParams])
    // Passed by the page that links here: the API has no endpoint to look a file up by its ID.
    const fileName = typeof name === 'string' && name ? name : 'Document'

    const back = backLink(from)

    // Not awaited: they stream in while the viewer loads. Without them, the comments panel asks for them itself.
    const comments = getComments(fileId).catch(() => null)

    return (
        <>
            <div className="mb-4 flex min-w-0 items-center gap-4">
                <Link href={back.href} className="shrink-0 text-accent hover:underline">&larr; {back.label}</Link>
                <h1 title={fileName} className="truncate text-xl text-heading">{fileName}</h1>
                {/* Its height is kept from the start, so the viewer does not move when the button shows. */}
                <div className="ml-auto flex h-8 shrink-0 items-center">
                    <Suspense>
                        <OwnerActions fileId={fileId} fileName={fileName} />
                    </Suspense>
                </div>
            </div>
            {/* The key starts over, without the last file's error and comments, when another file is opened. */}
            <FileView key={fileId} fileId={fileId} fileName={fileName} initialComments={comments} />
        </>
    )
}

/** Only a file's owner can share it. */
async function OwnerActions({ fileId, fileName }: { fileId: string, fileName: string }) {
    return await isOwnFile(fileId) && <ShareFileButton file={{ id: fileId, name: fileName }} />
}
