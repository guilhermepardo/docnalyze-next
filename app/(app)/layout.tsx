import Sidebar from "./_components/sidebar"

export default function Layout({ children }: { children: React.ReactNode }) {

    return (
        <div className="grid min-h-0 flex-1 grid-cols-[14rem_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] max-md:grid-cols-[minmax(0,1fr)] max-md:grid-rows-[auto_minmax(0,1fr)]">
            <Sidebar />
            <div className="min-h-0 min-w-0 overflow-auto px-6 max-md:px-4">
                {children}
            </div>
        </div>
    )

}
