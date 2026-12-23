'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function SidebarLink({ label, href, iconPath }: { label: string, href: string, iconPath: string }) {

    href = !href.startsWith('/') ? `/${href}` : href;
    const pathname = usePathname();
    // Nested pages (e.g. /documents/[document]) still mark their section as current.
    const current = pathname === href || pathname.startsWith(`${href}/`);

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
