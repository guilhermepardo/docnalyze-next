import { Suspense } from "react";
import AccountNav, { AccountNavFallback } from "./account-nav";
import ThemeToggle from "./theme-toggle";

export default function Navbar() {

    return (
        <header className="flex items-center justify-between gap-4 bg-nav px-6 py-3 text-nav-foreground max-md:px-4">
            <strong className="text-xl font-semibold">Docnalyze</strong>

            <div className="flex flex-wrap items-center gap-2">
                <Suspense fallback={<AccountNavFallback />}>
                    <AccountNav />
                </Suspense>

                <ThemeToggle />
            </div>
        </header>
    )

}
