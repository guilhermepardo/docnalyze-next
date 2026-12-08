'use client'

import { useLayoutEffect } from 'react'
import { readStoredTheme, THEME_STORAGE_KEY } from '@/lib/theme'

const iconProps = {
    viewBox: '0 0 24 24',
    width: 20,
    height: 20,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
} as const

export default function ThemeToggle() {
    useLayoutEffect(() => {
        document.documentElement.dataset.theme = readStoredTheme()
    }, [])

    function toggleTheme() {
        const root = document.documentElement
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
        root.dataset.theme = next
        try {
            localStorage.setItem(THEME_STORAGE_KEY, next)
        } catch {}
    }

    return (
        <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-nav-foreground transition-colors duration-150 hover:bg-nav-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nav-foreground"
        >
            <span className="contents dark:hidden">
                <svg {...iconProps}>
                    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                </svg>
                <span className="sr-only">Switch to dark theme</span>
            </span>
            <span className="hidden dark:contents">
                <svg {...iconProps}>
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </svg>
                <span className="sr-only">Switch to light theme</span>
            </span>
        </button>
    )
}
