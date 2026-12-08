'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function NavbarLink({ label, href }: { label: string, href: string }) {

    href = !href.startsWith('/') ? `/${href}` : href;
    const current = usePathname() === href;

    return (
        <Link
            href={href}
            aria-current={current ? 'page' : undefined}
            className={`rounded px-2 py-1 text-nav-foreground transition-colors duration-400 hover:bg-nav-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nav-foreground ${current ? 'bg-nav-hover font-semibold' : ''}`}
        >
            {label}
        </Link>
    )

}
