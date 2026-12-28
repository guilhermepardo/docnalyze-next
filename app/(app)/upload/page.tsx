import { unstable_rethrow } from 'next/navigation'
import { Suspense } from 'react'
import type { Result } from '@/lib/action-result'
import type { FolderOption } from '@/lib/folders'
import { listSubfolders } from './actions'
import UploadForm from './_components/upload-form'
import UploadFormSkeleton from './_components/upload-form-skeleton'
import UploadList from './_components/upload-list'

export default function Upload() {
    return (
        <main className="py-8">
            <h1 className="mb-4 text-[2em] text-heading">Upload</h1>

            <Suspense fallback={<UploadFormSkeleton />}>
                <UploadFormWithFolders />
            </Suspense>

            <UploadList />
        </main>
    )
}

async function UploadFormWithFolders() {
    let rootFolders: Result<FolderOption[]>
    try {
        rootFolders = await listSubfolders()
    } catch (e) {
        unstable_rethrow(e) // Next.js's own errors, such as the redirect of an expired session.
        console.error('Could not load the folders.', e)
        rootFolders = { ok: false, message: 'The server could not be reached.' }
    }
    return <UploadForm rootFolders={rootFolders} />
}
