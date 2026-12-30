'use client'

import '@syncfusion/ej2-material3-theme/styles/pdfviewer/index.css'
import { registerLicense } from '@syncfusion/ej2-base'
import {
    AllowedInteraction,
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
import type { CommentsStore } from './comments/comments-store'
import ViewerSkeleton from './viewer-skeleton'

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
    Annotation,
    FormFields,
)

/** Refitting the viewer draws its pages again, so it waits for a pause in the resizing. */
const REFIT_DELAY_MS = 150

type SyncfusionViewerProps = {
    fileId: string
    fileName: string
    /** Draws the comments' annotations in the document, and learns of those the user makes there. */
    comments: CommentsStore
}

export default function SyncfusionViewer({ fileId, fileName, comments }: SyncfusionViewerProps) {
    const router = useRouter()
    const container = useRef<HTMLDivElement>(null)
    const [error, setError] = useState('')
    /** Until the document opens or fails to, which includes asking for its password. */
    const [loading, setLoading] = useState(true)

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
            // Left out: opening another file (its annotations would be saved to this one), reordering pages
            // (annotations are placed by page number), undo (it would not reach the saved annotations) and
            // the viewer's own comments, which the panel beside it replaces. Also deleting annotations: only
            // the panel does, with their comment.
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
                    'AnnotationEditTool',
                ],
                // Only the kinds of annotation users can make: comments-store.ts takes any other off the page.
                annotationToolbarItems: [
                    'HighlightTool',
                    'UnderlineTool',
                    'StrikethroughTool',
                ],
            },
            contextMenuSettings: {
                contextMenuItems: [
                    ContextMenuItem.Copy,
                    ContextMenuItem.Highlight,
                    ContextMenuItem.Underline,
                    ContextMenuItem.Strikethrough,
                ],
            },
            enableCommentPanel: false,
            enablePageOrganizer: false,
            documentLoad: () => {
                setError('')
                setLoading(false)
            },
            documentLoadFailed: () => {
                setError(`Could not open "${fileName}". The file may not be a valid PDF.`)
                setLoading(false)
            },
            ajaxRequestFailed: ({ errorStatusCode, errorMessage }) => {
                setLoading(false)
                // Clears the cookie and leads to /sign-in, as lib/api.ts does.
                if (errorStatusCode === 401) router.replace('/session-expired')
                else setError(describeFailure(fileName, errorStatusCode, errorMessage))
            },
        })
        // Annotations stay as they were made: the ones made here, the saved ones and the PDF's own. Without
        // "Delete", the app itself could not take them off the page.
        for (const settings of [
            viewer.annotationSettings, viewer.highlightSettings, viewer.underlineSettings,
            viewer.strikethroughSettings, viewer.freeTextSettings,
        ]) {
            settings.isLock = true
            settings.allowedInteractions = [AllowedInteraction.Select, AllowedInteraction.Delete]
        }
        const detachComments = comments.attach(viewer)
        viewer.appendTo(element)
        // The file's ID, never a URL: the API checks the user may open it and gives the PDF server a signed link.
        viewer.load(fileId, '')

        // By itself, the viewer only follows the window's size, not the comments' width.
        let refitTimer: ReturnType<typeof setTimeout> | undefined
        let width = element.clientWidth
        const resizes = new ResizeObserver(() => {
            if (element.clientWidth === width) return
            width = element.clientWidth
            clearTimeout(refitTimer)
            refitTimer = setTimeout(() => width && viewer.updateViewerContainer(), REFIT_DELAY_MS)
        })
        resizes.observe(element)

        return () => {
            resizes.disconnect()
            clearTimeout(refitTimer)
            detachComments()
            viewer.destroy()
            element.remove()
            setLoading(true) // The next one starts over.
        }
    }, [fileId, fileName, router, comments])

    return (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            {error && <p role="alert" className="mb-4 text-danger wrap-anywhere">{error}</p>}
            {/* Its pages are wider than it until it is refitted after a resize. Isolated: its own layers stay under the floating chat. */}
            <div className="relative isolate flex min-h-0 min-w-0 flex-1 flex-col">
                <div ref={container} className="isolate min-h-0 min-w-0 flex-1 overflow-hidden" />
                {/* Over the viewer rather than instead of it: it measures its element as it starts. */}
                {loading && <ViewerSkeleton className="absolute inset-0" />}
            </div>
        </div>
    )
}

function describeFailure(fileName: string, status?: number, message?: string): string {
    if (status === 404) return `Could not open "${fileName}": it no longer exists or is no longer shared with you.`
    if (status === 502) return 'The PDF viewer service is unavailable. Try again in a moment.'
    return `Could not load "${fileName}"${message ? `: ${message}` : '.'}`
}
