import Skeleton from '@/components/ui/skeleton'

/** In the shape of a comment or reply: author and date, text, and buttons. `lastLine` is a width class. */
export default function CommentSkeleton({ lastLine }: { lastLine: string }) {
    return (
        <div aria-hidden="true" className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className={`h-4 ${lastLine}`} />
            <Skeleton className="size-5" />
        </div>
    )
}
