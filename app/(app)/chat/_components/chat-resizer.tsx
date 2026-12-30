'use client'

import { type KeyboardEvent, type PointerEvent, useState } from 'react'
import { changeChatSize, type ChatDimension, maxChatSize, MIN_CHAT_SIZE } from '@/lib/chat-view'

const KEYBOARD_STEP = 24

const EDGES = {
    width: {
        orientation: 'vertical',
        grows: 'ArrowLeft',
        shrinks: 'ArrowRight',
        className: 'inset-y-0 -left-1.5 w-3 cursor-col-resize',
        barClassName: 'h-12 w-1',
    },
    height: {
        orientation: 'horizontal',
        grows: 'ArrowUp',
        shrinks: 'ArrowDown',
        className: 'inset-x-0 -top-1.5 h-3 cursor-row-resize',
        barClassName: 'h-1 w-12',
    },
} as const

type ChatResizerProps = {
    dimension: ChatDimension
    /** In pixels. */
    size: number
}

/**
 * The left edge of the chat, for its width, or the top one, for its height: dragged, or moved with the arrows.
 * The opposite edges stay in place. Its parent is the chat.
 */
export default function ChatResizer({ dimension, size }: ChatResizerProps) {
    const { orientation, grows, shrinks, className, barClassName } = EDGES[dimension]
    /** Where the drag in progress started; null when there is none. */
    const [drag, setDrag] = useState<{ position: number, size: number } | null>(null)

    const position = (e: PointerEvent) => dimension === 'width' ? e.clientX : e.clientY
    /** The size on screen: a small window may not have room for the one chosen. */
    const shownSize = (handle: HTMLElement) => handle.parentElement!.getBoundingClientRect()[dimension]

    /** Captures the pointer, so the drag goes on over the PDF viewer, which handles pointer events itself. */
    function startDrag(e: PointerEvent<HTMLDivElement>) {
        if (e.button !== 0) return
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        setDrag({ position: position(e), size: shownSize(e.currentTarget) })
    }

    function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
        if (e.key !== grows && e.key !== shrinks) return
        e.preventDefault()
        changeChatSize(dimension, shownSize(e.currentTarget) + (e.key === grows ? KEYBOARD_STEP : -KEYBOARD_STEP))
    }

    return (
        <div
            role="separator"
            tabIndex={0}
            aria-label={`Chat ${dimension}`}
            aria-orientation={orientation}
            aria-valuemin={MIN_CHAT_SIZE}
            aria-valuemax={Math.round(maxChatSize(dimension))}
            aria-valuenow={Math.round(size)}
            aria-valuetext={`${Math.round(size)} pixels`}
            title="Drag to resize"
            onPointerDown={startDrag}
            onPointerMove={(e) => drag && changeChatSize(dimension, drag.size + drag.position - position(e))}
            onLostPointerCapture={() => setDrag(null)}
            onKeyDown={onKeyDown}
            className={`group absolute z-1 flex touch-none items-center justify-center outline-none max-md:hidden ${className}`}
        >
            <span className={`rounded-xs group-hover:bg-primary group-focus-visible:bg-primary group-focus-visible:ring-3 group-focus-visible:ring-primary-ring ${barClassName} ${drag ? 'bg-primary' : 'bg-border-hover'}`} />
        </div>
    )
}
