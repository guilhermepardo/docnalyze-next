'use client'

import dynamic from 'next/dynamic'
import Skeleton from '@/components/ui/skeleton'

/** Browser only, and in its own bundle: Syncfusion's viewer is large and needs the DOM. */
const PdfViewer = dynamic(() => import('./syncfusion-viewer'), {
    ssr: false,
    loading: () => <Skeleton className="min-h-0 flex-1" />,
})

export default PdfViewer
