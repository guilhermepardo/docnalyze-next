import { unstable_rethrow } from 'next/navigation'
import { Suspense } from 'react'
import ShareFileProvider from '@/components/share-file/share-file-provider'
import type { Result } from '@/lib/action-result'
import DocumentManager from './_components/document-manager'
import DocumentsSkeleton from './_components/documents-skeleton'
import { loadTree } from './actions'
import type { Tree } from './rows'

export default function Documents() {
    return (
        // Only the table scrolls. On very short screens the page does too, rather than squeezing the table away.
        <main className="flex h-full min-h-96 flex-col py-8">
            <h1 className="mb-4 text-[2em] text-heading">Document Manager</h1>

            <ShareFileProvider>
                <Suspense fallback={<DocumentsSkeleton />}>
                    <RootFolder />
                </Suspense>
            </ShareFileProvider>
        </main>
    )
}

async function RootFolder() {
    let initial: Result<Tree>
    try {
        initial = await loadTree(null, [])
    } catch (e) {
        unstable_rethrow(e) // Next.js's own errors, such as the redirect of an expired session.
        console.error('Could not load the documents.', e)
        initial = { ok: false, message: 'The server could not be reached.' }
    }
    return <DocumentManager initial={initial} />
}
