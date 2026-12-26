'use client'

import { type KeyboardEvent, useEffect, useLayoutEffect, useRef } from 'react'

type ContextMenuProps = {
    /** Where it was asked for, in the window (`clientX` and `clientY` of the event). */
    x: number
    y: number
    /** What the menu is about, for screen readers. */
    label: string
    items: { label: string, onSelect: () => void }[]
    onClose: () => void
}

/** Open for as long as it is mounted. */
export default function ContextMenu({ x, y, label, items, onClose }: ContextMenuProps) {
    const menu = useRef<HTMLDivElement>(null)

    useLayoutEffect(() => {
        const element = menu.current!
        const focusedBefore = document.activeElement
        element.showPopover()
        // Kept inside the window when opened near its right or bottom edge.
        element.style.left = `${Math.max(0, Math.min(x, window.innerWidth - element.offsetWidth))}px`
        element.style.top = `${Math.max(0, Math.min(y, window.innerHeight - element.offsetHeight))}px`
        element.querySelector('button')?.focus({ preventScroll: true })

        return () => {
            if (focusedBefore instanceof HTMLElement) focusedBefore.focus({ preventScroll: true })
        }
    }, [x, y])

    useEffect(() => {
        const listeners = new AbortController()
        const { signal } = listeners
        document.addEventListener('pointerdown', (e) => {
            if (!menu.current?.contains(e.target as Node)) onClose()
        }, { signal, capture: true })
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape' && e.key !== 'Tab') return
            e.preventDefault()
            onClose()
        }, { signal, capture: true }) // Ahead of what is under the menu, which can then ignore the key.
        document.addEventListener('scroll', onClose, { signal, capture: true })
        window.addEventListener('resize', onClose, { signal })
        window.addEventListener('blur', onClose, { signal })
        return () => listeners.abort()
    }, [onClose])

    function moveFocus(e: KeyboardEvent<HTMLDivElement>) {
        const buttons = [...e.currentTarget.querySelectorAll('button')]
        const current = buttons.findIndex((button) => button === document.activeElement)
        const next = {
            ArrowDown: (current + 1) % buttons.length,
            ArrowUp: (current <= 0 ? buttons.length : current) - 1,
            Home: 0,
            End: buttons.length - 1,
        }[e.key]
        if (next === undefined) return
        e.preventDefault() // Scrolling the page would close the menu.
        buttons[next].focus({ preventScroll: true })
    }

    return (
        <div
            ref={menu}
            // In the top layer, so nothing clips it. Not "auto", which would close it as soon as the
            // right button is released where browsers open context menus on press (Linux, macOS).
            popover="manual"
            role="menu"
            aria-label={label}
            onKeyDown={moveFocus}
            onContextMenu={(e) => e.preventDefault()}
            className="fixed inset-auto m-0 min-w-40 rounded-md border border-border bg-background py-1 text-foreground shadow-lg"
        >
            {items.map(({ label, onSelect }) => (
                <button
                    key={label}
                    type="button"
                    role="menuitem"
                    onClick={() => { onClose(); onSelect() }}
                    className="block w-full cursor-pointer px-4 py-1.5 text-left outline-none hover:bg-sidebar-hover hover:text-sidebar-hover-foreground focus-visible:bg-sidebar-hover focus-visible:text-sidebar-hover-foreground"
                >
                    {label}
                </button>
            ))}
        </div>
    )
}
