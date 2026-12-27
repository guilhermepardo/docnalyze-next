export type Theme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'docnalyze-theme'

export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${THEME_STORAGE_KEY}")}catch(e){}if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}var r=document.documentElement;r.dataset.theme=t;r.classList.toggle("e-dark-mode",t==="dark")})()`

/** Applies a theme as THEME_SCRIPT does: `data-theme` for our own styles, `e-dark-mode` for Syncfusion's. */
export function applyTheme(theme: Theme) {
    const root = document.documentElement
    root.dataset.theme = theme
    root.classList.toggle('e-dark-mode', theme === 'dark')
}

export function readStoredTheme(): Theme {
    try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY)
        if (saved === 'light' || saved === 'dark') return saved
    } catch {}
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
