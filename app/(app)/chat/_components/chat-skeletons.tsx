import Skeleton from '@/components/ui/skeleton'

/** Stands in for the messages and the form under them, in the page and in the chat over the other pages. */
export function ConversationSkeleton() {
    return (
        <>
            <p role="status" className="sr-only">Loading the conversation…</p>
            <div aria-hidden="true" className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden pr-2">
                {['h-10 w-2/5', 'h-16 w-3/5', 'h-10 w-1/2', 'h-10 w-1/3'].map((size) => (
                    <div key={size} className="flex shrink-0 flex-col items-end gap-1">
                        <Skeleton className={`rounded-lg ${size}`} />
                        <Skeleton className="h-3 w-24" />
                    </div>
                ))}
            </div>
            <div aria-hidden="true" className="mt-4 flex shrink-0 items-end gap-2">
                <Skeleton className="h-16.5 flex-1" />
                <Skeleton className="h-11 w-20" />
            </div>
        </>
    )
}

export function ConversationListSkeleton() {
    return (
        <>
            <p role="status" className="sr-only">Loading your conversations…</p>
            <div aria-hidden="true" className="flex flex-col gap-4 px-3 py-2">
                {['w-4/5', 'w-3/5', 'w-2/3'].map((width) => <Skeleton key={width} className={`h-4 ${width}`} />)}
            </div>
        </>
    )
}
