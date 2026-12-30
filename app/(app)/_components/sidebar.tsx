import SidebarLink from "./sidebar-link"

const SIDEBAR_ITEMS = [
    {
        label: 'Upload',
        href: '/upload',
        icon: 'M12 16V4M7 9l5-5 5 5M4 20h16',
    },
    {
        label: 'Documents',
        href: '/documents',
        icon: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
    },
    {
        label: 'Recent',
        href: '/recent',
        // Clock face.
        icon: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
    },
]

export default function Sidebar() {

    return (
        // No side padding on desktop: link backgrounds run edge to edge.
        // At phone width the sidebar becomes a row of links under the navbar.
        <aside className="flex w-56 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border bg-background py-4 max-md:w-auto max-md:flex-row max-md:flex-wrap max-md:items-center max-md:gap-1 max-md:border-r-0 max-md:border-b max-md:px-4 max-md:py-2">
            <nav aria-label="Main" className="flex flex-col gap-1 max-md:flex-row max-md:flex-wrap">
                {SIDEBAR_ITEMS.map((item) =>
                    <SidebarLink key={item.href} label={item.label} href={item.href} iconPath={item.icon} />
                )}
            </nav>
        </aside>
    )

}
