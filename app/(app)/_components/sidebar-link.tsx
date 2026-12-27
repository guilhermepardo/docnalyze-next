'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';

type SidebarLinkProps = { label: string, href: string, iconPath: string };

export default function SidebarLink(props: SidebarLinkProps) {
    return (
        // The path of a dynamic route (e.g. /documents/[fileId]/view) is unknown when it is prerendered:
        // until it is, the link shows without its highlight.
        <Suspense fallback={<LinkContent {...props} current={false} />}>
            <CurrentAwareLink {...props} />
        </Suspense>
    )
}

function CurrentAwareLink(props: SidebarLinkProps) {
    const pathname = usePathname();
    // Nested pages (e.g. /documents/[fileId]/view) still mark their section as current.
    const current = pathname === props.href || pathname.startsWith(`${props.href}/`);

    return <LinkContent {...props} current={current} />
}

function LinkContent({ label, href, iconPath, current }: SidebarLinkProps & { current: boolean }) {
    // Hover is a light red tint, so the solid red stays reserved for the current page.
    const stateClasses = current
        ? 'bg-nav font-semibold text-nav-foreground'
        : 'font-medium text-foreground hover:bg-sidebar-hover hover:text-sidebar-hover-foreground';

    return (
        <Link
            href={href}
            aria-current={current ? 'page' : undefined}
            className={`flex w-full items-center gap-3 px-5 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary max-md:w-auto max-md:rounded-md max-md:px-3 max-md:py-2 ${stateClasses}`}
        >
            <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d={iconPath} />
            </svg>

            {label}
        </Link>
    )
}
