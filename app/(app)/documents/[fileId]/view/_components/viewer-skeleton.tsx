import Skeleton from '@/components/ui/skeleton'

const LINE_WIDTHS = ['w-1/2', 'w-full', 'w-11/12', 'w-full', 'w-4/5', 'w-full', 'w-5/6', 'w-full', 'w-2/3']

/** In the shape of the PDF viewer: its toolbar, and a page of text. */
export default function ViewerSkeleton({ className = '' }: { className?: string }) {
    return (
        <div className={`flex min-h-0 min-w-0 flex-col overflow-hidden border border-border bg-background ${className}`}>
            <p role="status" className="sr-only">Loading the document…</p>
            <div aria-hidden="true" className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border px-4">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-6 w-24" />
            </div>
            <div aria-hidden="true" className="min-h-0 flex-1 overflow-hidden bg-background-soft px-4 pt-4">
                <div className="mx-auto flex h-full max-w-2xl flex-col gap-5 border border-b-0 border-border bg-background p-[8%]">
                    {LINE_WIDTHS.map((width, i) => <Skeleton key={i} className={`h-4 shrink-0 ${width}`} />)}
                </div>
            </div>
        </div>
    )
}
