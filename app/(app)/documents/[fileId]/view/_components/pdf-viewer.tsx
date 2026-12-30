'use client'

import dynamic from 'next/dynamic'
import ViewerSkeleton from './viewer-skeleton'

/** Browser only, and in its own bundle: Syncfusion's viewer is large and needs the DOM. */
const PdfViewer = dynamic(() => import('./syncfusion-viewer'), {
    ssr: false,
    loading: () => <ViewerSkeleton className="flex-1" />,
})

export default PdfViewer
