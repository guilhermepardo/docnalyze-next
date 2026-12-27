import { Suspense } from 'react'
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
    return <UploadForm rootFolders={await listSubfolders()} />
}
