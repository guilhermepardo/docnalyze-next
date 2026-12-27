import { signOut } from '@/app/(auth)/actions'
import { getOptionalUser } from '@/lib/dal'
import NavbarLink from './navbar-link'

const NAV_CLASS = 'flex flex-wrap items-center gap-2'

/** Reads the session, so it must render inside <Suspense> (cacheComponents treats cookies as runtime data). */
export default async function AccountNav() {
    const user = await getOptionalUser()

    return (
        <nav aria-label="Account" className={NAV_CLASS}>
            {user ? (
                <>
                    <span className="px-2 py-1">{user.first_name}</span>
                    <form action={signOut}>
                        <button
                            type="submit"
                            className="cursor-pointer rounded px-2 py-1 text-nav-foreground transition-colors duration-400 hover:bg-nav-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nav-foreground"
                        >
                            Sign out
                        </button>
                    </form>
                </>
            ) : (
                <>
                    <NavbarLink href="/sign-in" label="Sign in" />
                    <NavbarLink href="/sign-up" label="Sign up" />
                </>
            )}
        </nav>
    )
}

/** Holds the row's height while the session is read, without flashing the signed-out links. */
export function AccountNavFallback() {
    return <nav aria-label="Account" aria-busy="true" className={`${NAV_CLASS} min-h-8`} />
}
