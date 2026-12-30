import Skeleton from '@/components/ui/skeleton'
import FolderSelectSkeleton from './folder-select-skeleton'

/** Same layout as the form, so nothing moves once the folders load. */
export default function UploadFormSkeleton() {
    return (
        <>
            <p role="status" className="sr-only">Loading folders…</p>
            <div aria-hidden="true">
                <div className="mb-4 flex flex-wrap items-end gap-x-4 gap-y-2">
                    <FolderSelectSkeleton />
                    <Skeleton className="h-11 w-32" />
                </div>
                <div className="mb-4 flex h-5 items-center"><Skeleton className="h-3.5 w-48" /></div>
            </div>
        </>
    )
}
