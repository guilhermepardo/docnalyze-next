import Skeleton from '@/components/ui/skeleton'

/** Same layout as the form, so nothing moves once the folders load. */
export default function UploadFormSkeleton() {
    return (
        <>
            <p role="status" className="sr-only">Loading folders…</p>
            <div aria-hidden="true">
                <div className="mb-4 flex flex-wrap items-end gap-x-4 gap-y-2">
                    <div className="flex w-full max-w-80 flex-col gap-[0.4rem]">
                        <div className="flex h-5 items-center"><Skeleton className="h-3.5 w-20" /></div>
                        <Skeleton className="h-11 w-full" />
                    </div>
                    <Skeleton className="h-11 w-32" />
                </div>
                <div className="mb-4 flex h-5 items-center"><Skeleton className="h-3.5 w-48" /></div>
            </div>
        </>
    )
}
