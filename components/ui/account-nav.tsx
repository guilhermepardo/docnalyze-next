import { unstable_rethrow } from 'next/navigation'
import { signOut } from '@/app/(auth)/actions'
import ChatButton from '@/components/chat-button'
import NotificationBell from '@/components/notifications/notification-bell'
import { getOptionalUser, getOptionalUserId } from '@/lib/dal'
import NavbarLink from './navbar-link'
import Skeleton from './skeleton'

const NAV_CLASS = 'flex flex-wrap items-center gap-2'

/** Reads the session, so it must render inside <Suspense> (cacheComponents treats cookies as runtime data). */
export default async function AccountNav() {
    const userId = await getOptionalUserId()
    const firstName = userId && await readFirstName()

    return (
        <nav aria-label="Account" className={NAV_CLASS}>
            {userId ? (
                <>
                    <ChatButton />
                    {/* The key starts over for another user. */}
                    <NotificationBell key={userId} />
                    {/* Phones have no room for it beside the buttons. */}
                    {firstName && <span className="px-2 py-1 max-sm:hidden">{firstName}</span>}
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

/** Null when the API cannot tell: this is on every page, which must not all fail with it. */
async function readFirstName(): Promise<string | null> {
    try {
        return (await getOptionalUser())?.first_name ?? null
    } catch (e) {
        unstable_rethrow(e) // Next.js's own errors, such as the redirect of an expired session.
        console.error('Could not load the signed-in user.', e)
        return null
    }
}

/** Stands in for the links and buttons while the session is read: signed in or not, which is not known yet. */
export function AccountNavFallback() {
    return (
        <nav aria-label="Account" aria-busy="true" className={`${NAV_CLASS} min-h-9`}>
            {/* The usual gray would hardly show on the bar. */}
            <Skeleton className="h-6 w-16 bg-nav-hover!" />
            <Skeleton className="h-6 w-16 bg-nav-hover!" />
        </nav>
    )
}
