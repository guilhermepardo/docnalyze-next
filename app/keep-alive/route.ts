/** Does nothing itself: proxy.ts refreshes the session's token on the way here when it is due (see lib/keep-session.ts). */
export function POST() {
    return new Response(null, { status: 204 })
}
