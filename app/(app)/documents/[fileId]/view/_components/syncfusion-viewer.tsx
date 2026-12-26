'use client'

import '@syncfusion/ej2-material3-theme/styles/pdfviewer/index.css'
import { registerLicense } from '@syncfusion/ej2-base'
import {
    Annotation,
    BookmarkView,
    ContextMenuItem,
    FormFields,
    LinkAnnotation,
    Magnification,
    Navigation,
    PdfViewer,
    Print,
    TextSearch,
    TextSelection,
    ThumbnailView,
    Toolbar,
} from '@syncfusion/ej2-pdfviewer'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

registerLicense(process.env.NEXT_PUBLIC_SYNCFUSION_LICENSE_KEY ?? '')

PdfViewer.Inject(
    Toolbar,
    Magnification,
    Navigation,
    LinkAnnotation,
    BookmarkView,
    ThumbnailView,
    Print,
    TextSelection,
    TextSearch,
    Annotation, // Draws the annotations a PDF already has; the tools to add more are left out.
    FormFields,
)

export default function SyncfusionViewer({ fileId, fileName }: { fileId: string, fileName: string }) {
    const router = useRouter()
    const container = useRef<HTMLDivElement>(null)
    const [error, setError] = useState('')

    // Not Syncfusion's React component: Next.js hides visited pages rather than unmounting them, then
    // runs their effects again when they are shown, so the viewer must be easy to destroy and recreate.
    useEffect(() => {
        const element = document.createElement('div')
        element.id = 'pdf-viewer' // Syncfusion derives the IDs of everything inside from it.
        container.current!.append(element)

        const viewer = new PdfViewer({
            // Absolute: the viewer also sends requests from a blob worker, where relative URLs are invalid.
            serviceUrl: `${window.location.origin}/pdfviewer`, // app/pdfviewer/[action]/route.ts
            // Unload, sent when the viewer is destroyed, leaves the session cookie out otherwise.
            ajaxRequestSettings: { withCredentials: true },
            showNotificationDialog: false, // Failed requests are reported above the viewer instead.
            height: '100%',
            downloadFileName: fileName,
            // Left out: opening another file, and everything that edits this one, as nothing is saved yet.
            toolbarSettings: {
                showTooltip: true,
                toolbarItems: [
                    'PageNavigationTool',
                    'MagnificationTool',
                    'PanTool',
                    'SelectionTool',
                    'SearchOption',
                    'PrintOption',
                    'DownloadOption',
                ],
            },
            contextMenuSettings: { contextMenuItems: [ContextMenuItem.Copy] },
            enableCommentPanel: false,
            enablePageOrganizer: false,
            documentLoad: () => setError(''),
            documentLoadFailed: () => setError(`Could not open "${fileName}". The file may not be a valid PDF.`),
            ajaxRequestFailed: ({ errorStatusCode, errorMessage }) => {
                // Clears the cookie and leads to /sign-in, as lib/api.ts does.
                if (errorStatusCode === 401) router.replace('/session-expired')
                else setError(describeFailure(fileName, errorStatusCode, errorMessage))
            },
        })
        viewer.appendTo(element)
        // The file's ID, never a URL: the API checks the user may open it and gives the PDF server a signed link.
        viewer.load(fileId, '')

        return () => {
            viewer.destroy()
            element.remove()
        }
    }, [fileId, fileName, router])

    return (
        <>
            {error && <p role="alert" className="mb-4 text-danger wrap-anywhere">{error}</p>}
            <div ref={container} className="min-h-0 min-w-0 flex-1 overflow-hidden" />
        </>
    )
}

function describeFailure(fileName: string, status?: number, message?: string): string {
    if (status === 404) return `Could not open "${fileName}": it no longer exists or is no longer shared with you.`
    if (status === 502) return 'The PDF viewer service is unavailable. Try again in a moment.'
    return `Could not load "${fileName}"${message ? `: ${message}` : '.'}`
}
