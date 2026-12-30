'use client'

import { usePathname } from 'next/navigation'
import { type ReactNode, Suspense } from 'react'
import { isFileViewPath } from '@/lib/file-links'

/** Leaves the sidebar out of the file viewer's page, which gives the document its room. */
export default function SidebarVisibility({ children }: { children: ReactNode }) {
    return (
        // The path of a dynamic route is unknown when it is prerendered. Until it is, that page's own mark hides the
        // sidebar. Not afterwards: Next.js keeps visited pages in the document, hidden, and the mark with them.
        <Suspense fallback={<div className="contents in-[:has([data-file-view])]:hidden">{children}</div>}>
            <PathAware>{children}</PathAware>
        </Suspense>
    )
}

function PathAware({ children }: { children: ReactNode }) {
    return isFileViewPath(usePathname()) ? null : children
}
