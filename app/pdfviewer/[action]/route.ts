import { getSession } from '@/lib/session'

/**
 * Forwards the PDF viewer's requests (Load, RenderPdfPages, …) to the API's own viewer proxy. The
 * viewer runs in the browser, which cannot read the API token (it is encrypted in an httpOnly
 * cookie), so it is added here. The API decides which actions and which files the user may open.
 *
 * Does not use lib/api.ts: that redirects on a 401, which means nothing to the viewer's background requests.
 */
export async function POST(req: Request, { params }: RouteContext<'/pdfviewer/[action]'>) {
    const session = await getSession()
    if (!session) return Response.json({ message: 'Unauthenticated.' }, { status: 401 })

    const { action } = await params
    // It becomes part of the API's URL, where a decoded "../" would lead to other endpoints.
    if (!/^[A-Za-z]+$/.test(action)) return Response.json({ message: 'Not found.' }, { status: 404 })

    try {
        const res = await fetch(`${process.env.DOCNALYZE_API_URL}/pdfviewer/${action}`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': req.headers.get('Content-Type') ?? 'application/json',
                Authorization: `Bearer ${session.token}`,
            },
            body: await req.text(),
            cache: 'no-store',
            signal: req.signal,
        })
        return new Response(res.body, {
            status: res.status,
            headers: { 'Content-Type': res.headers.get('Content-Type') ?? 'application/json' },
        })
    } catch {
        return Response.json({ message: 'The API could not be reached.' }, { status: 502 })
    }
}
