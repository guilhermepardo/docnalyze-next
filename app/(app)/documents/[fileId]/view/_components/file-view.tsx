'use client'

import { useSearchParams } from 'next/navigation'
import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { FileComment } from '@/lib/comments'
import { linkedComment, withoutLinkedComment } from '@/lib/file-links'
import { keepSessionAlive } from '@/lib/keep-session'
import CommentsPanel from './comments/comments-panel'
import { CommentsStore } from './comments/comments-store'
import PdfViewer from './pdf-viewer'

/** The comments' share of the width they have with the viewer, in percent. */
const MAX_COMMENTS_SHARE = 45
const DEFAULT_COMMENTS_SHARE = 30
/** Narrower than this, the comments' buttons and dates no longer fit. */
const MIN_COMMENTS_WIDTH_PX = 260
const KEYBOARD_STEP = 2
/** localStorage key: the width is kept for every file, in this browser. */
const COMMENTS_SHARE_KEY = 'docnalyze-comments-width'

const subscribe = () => () => {}

/** The share used last, or the default when there is none or it is not valid. Storage can throw in private mode. */
function savedCommentsShare(): number {
    try {
        const share = Number(localStorage.getItem(COMMENTS_SHARE_KEY))
        if (share > 0 && share <= MAX_COMMENTS_SHARE) return share
    } catch {}
    return DEFAULT_COMMENTS_SHARE
}

type FileViewProps = {
    fileId: string
    fileName: string
    /** The main comments, sent with the page; null when they could not be loaded. */
    initialComments: Promise<FileComment[] | null>
}

/** A file in the PDF viewer, with the comments on it beside it, or under it on small screens. */
export default function FileView({ fileId, fileName, initialComments }: FileViewProps) {
    const [store] = useState(() => new CommentsStore(fileId, initialComments))
    useEffect(() => store.start(), [store])
    // The viewer's own requests do not go through proxy.ts, so reading alone would let the session expire.
    useEffect(keepSessionAlive, [])

    // From a notification, which can also be followed while the file is already open.
    const searchParams = useSearchParams()
    useEffect(() => {
        const comment = linkedComment(searchParams)
        if (!comment) return
        store.show(comment.id, comment.parent_id)
        window.history.replaceState(null, '', withoutLinkedComment(window.location.href))
    }, [store, searchParams])

    const content = useRef<HTMLDivElement>(null)
    const savedShare = useSyncExternalStore(subscribe, savedCommentsShare, () => DEFAULT_COMMENTS_SHARE)
    const [chosenShare, setChosenShare] = useState<number | null>(null)
    const share = chosenShare ?? savedShare
    /** Where the drag in progress started; null when there is none. */
    const [drag, setDrag] = useState<{ x: number, share: number } | null>(null)

    const contentWidth = () => content.current?.clientWidth || 1

    function changeShare(wanted: number) {
        const min = (MIN_COMMENTS_WIDTH_PX / contentWidth()) * 100
        const next = Math.min(Math.max(wanted, min), MAX_COMMENTS_SHARE)
        setChosenShare(next)
        try {
            localStorage.setItem(COMMENTS_SHARE_KEY, String(next))
        } catch {} // Not kept; the width still applies until the page is left.
    }

    /** Captures the pointer, so the drag goes on over the viewer, which handles pointer events itself. */
    function startDrag(e: PointerEvent<HTMLDivElement>) {
        if (e.button !== 0) return
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        // From the width shown: the share may be under the minimum in a window made smaller since.
        const shown = e.currentTarget.nextElementSibling?.getBoundingClientRect().width ?? 0
        setDrag({ x: e.clientX, share: (shown / contentWidth()) * 100 })
    }

    function onKeyDown(e: KeyboardEvent) {
        const step = { ArrowLeft: KEYBOARD_STEP, ArrowRight: -KEYBOARD_STEP }[e.key]
        if (!step) return
        e.preventDefault()
        changeShare(share + step)
    }

    return (
        <div ref={content} className={`flex min-h-0 flex-1 max-lg:flex-col max-lg:gap-4 ${drag ? 'select-none' : ''}`}>
            <PdfViewer fileId={fileId} fileName={fileName} comments={store} />
            <div
                role="separator"
                tabIndex={0}
                aria-label="Comments width"
                aria-orientation="vertical"
                aria-valuemin={0}
                aria-valuemax={MAX_COMMENTS_SHARE}
                aria-valuenow={Math.round(share)}
                aria-valuetext={`${Math.round(share)}%`}
                title="Drag to resize"
                onPointerDown={startDrag}
                onPointerMove={(e) => drag && changeShare(drag.share + ((drag.x - e.clientX) / contentWidth()) * 100)}
                onLostPointerCapture={() => setDrag(null)}
                onKeyDown={onKeyDown}
                className="group flex w-4 shrink-0 cursor-col-resize touch-none items-center justify-center outline-none max-lg:hidden"
            >
                <span className={`h-12 w-1 rounded-xs group-hover:bg-primary group-focus-visible:bg-primary group-focus-visible:ring-3 group-focus-visible:ring-primary-ring ${drag ? 'bg-primary' : 'bg-border-hover'}`} />
            </div>
            <CommentsPanel
                store={store}
                style={{
                    '--share': `${share}%`,
                    '--min-width': `${MIN_COMMENTS_WIDTH_PX}px`,
                    '--max-width': `${MAX_COMMENTS_SHARE}%`,
                } as CSSProperties}
                className="max-lg:max-h-2/5 lg:w-[max(var(--share),var(--min-width))] lg:max-w-(--max-width) lg:shrink-0"
            />
        </div>
    )
}
