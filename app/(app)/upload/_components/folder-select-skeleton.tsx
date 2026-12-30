import Skeleton from '@/components/ui/skeleton'

/** Same size as a folder dropdown with its label. */
export default function FolderSelectSkeleton() {
    return (
        <div aria-hidden="true" className="flex w-full max-w-80 flex-col gap-[0.4rem]">
            <div className="flex h-5 items-center"><Skeleton className="h-3.5 w-20" /></div>
            <Skeleton className="h-11 w-full" />
        </div>
    )
}
