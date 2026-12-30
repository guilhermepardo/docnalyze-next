import { Suspense } from "react"
import Sidebar from "./_components/sidebar"
import SidebarVisibility from "./_components/sidebar-visibility"
import ChatDock from "./chat/_components/chat-dock"

export default function Layout({ children }: { children: React.ReactNode }) {

    return (
        <div className="relative flex min-h-0 flex-1 max-md:flex-col">
            <SidebarVisibility>
                <Sidebar />
            </SidebarVisibility>
            <div className="min-h-0 min-w-0 flex-1 overflow-auto px-6 max-md:px-4">
                {children}
            </div>
            <Suspense fallback={null}>
                <ChatDock />
            </Suspense>
        </div>
    )

}
