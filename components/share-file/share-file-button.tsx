'use client'

import Button from '@/components/ui/button'
import { useShareFile } from './share-file-provider'

/** Opens the share panel for one of the user's own files. */
export default function ShareFileButton({ file: { id, name } }: { file: { id: string, name: string } }) {
    const { shareFile, sharingId } = useShareFile()

    return (
        <Button size="sm" aria-haspopup="dialog" aria-expanded={sharingId === id} onClick={() => shareFile({ id, name })}>
            Share File
        </Button>
    )
}
