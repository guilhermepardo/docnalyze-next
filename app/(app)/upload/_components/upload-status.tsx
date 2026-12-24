import type { UploadStatus as Status } from '@/lib/uploads'

const STATUSES: Record<Status, { label: string, color: string }> = {
    uploading: { label: 'Uploading', color: 'text-accent' },
    processing: { label: 'Processing', color: 'text-accent' },
    processed: { label: 'Processed', color: 'text-success' },
    rejected: { label: 'Rejected', color: 'text-danger' },
    failed: { label: 'Failed', color: 'text-danger' },
}

export default function UploadStatus({ status }: { status: Status }) {
    const { label, color } = STATUSES[status]

    return (
        <span role="status" className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-current px-2 text-xs/5 font-semibold ${color}`}>
            {(status === 'uploading' || status === 'processing') && (
                <span aria-hidden="true" className="size-2.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />
            )}
            {label}
        </span>
    )
}
