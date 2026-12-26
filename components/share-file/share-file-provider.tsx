'use client'

import { createContext, type ReactNode, useCallback, useContext, useLayoutEffect, useState } from 'react'
import ShareFilePanel from './share-file-panel'

type SharedFile = { id: string, name: string }

type ShareFile = {
    /** Opens the share panel for one of the user's own files. */
    shareFile: (file: SharedFile) => void
    /** The file the panel is open for. */
    sharingId: string | null
}

const ShareFileContext = createContext<ShareFile | null>(null)

export function useShareFile(): ShareFile {
    const context = useContext(ShareFileContext)
    if (!context) throw new Error('useShareFile needs a <ShareFileProvider> above it.')
    return context
}

/**
 * Holds the share panel for the page inside it. Put it above any list that reloads: sharing reloads
 * the page's data, and the panel must stay open even if the list is then empty or fails to load.
 */
export default function ShareFileProvider({ children }: { children: ReactNode }) {
    const [file, setFile] = useState<SharedFile | null>(null)
    const close = useCallback(() => setFile(null), [])

    // Next.js hides visited pages rather than unmounting them: without this, going back would show the panel again.
    useLayoutEffect(() => close, [close])

    return (
        <ShareFileContext value={{ shareFile: setFile, sharingId: file?.id ?? null }}>
            {children}
            {file && <ShareFilePanel key={file.id} file={file} onClose={close} />}
        </ShareFileContext>
    )
}
