'use client'

import { useRouter } from 'next/navigation'
import { startTransition, useOptimistic } from 'react'
import { filtersHref, type RecentFilters } from '../filters'

export default function RecentFilesFilters({ filters }: { filters: RecentFilters }) {
    const router = useRouter()
    // The controls answer at once, while the list for the new URL loads.
    const [current, setCurrent] = useOptimistic(filters)

    function change(changes: Partial<RecentFilters>) {
        const next = { ...current, ...changes }
        startTransition(() => {
            setCurrent(next)
            router.replace(filtersHref(next), { scroll: false })
        })
    }

    return (
        <div role="group" aria-label="Filter recent files" className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Checkbox label="My Files" checked={current.myFiles} onChange={(myFiles) => change({ myFiles })} />
            <Checkbox label="Shared with me" checked={current.sharedWithMe} onChange={(sharedWithMe) => change({ sharedWithMe })} />
        </div>
    )
}

function Checkbox({ label, checked, onChange }: { label: string, checked: boolean, onChange: (checked: boolean) => void }) {
    return (
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-[0.4rem]">
            <input
                type="checkbox"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className="size-4 cursor-pointer accent-primary"
            />
            {label}
        </label>
    )
}
