import NavbarLink from "./navbar-link";
import ThemeToggle from "./theme-toggle";

export default function Navbar() {

    return (
        <header className="flex items-center justify-between gap-4 bg-nav px-6 py-3 text-nav-foreground max-md:px-4">
            <strong className="text-xl font-semibold">Docnalyze</strong>

            <div className="flex flex-wrap items-center gap-2">
                <nav aria-label="Account" className="flex flex-wrap items-center gap-2">
                    <NavbarLink href="/sign-in" label="Sign in" />
                    <NavbarLink href="/sign-up" label="Sign up" />
                </nav>

                <ThemeToggle />
            </div>
        </header>
    )

}
