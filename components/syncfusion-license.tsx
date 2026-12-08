'use client'

import { registerLicense } from '@syncfusion/ej2-base'

// Runs when this module is first evaluated, so before any Syncfusion component renders.
// Rendered once from the root layout; the component itself outputs nothing.
const licenseKey = process.env.NEXT_PUBLIC_SYNCFUSION_LICENSE_KEY
if (licenseKey) {
    registerLicense(licenseKey)
} else if (process.env.NODE_ENV === 'development') {
    console.warn('NEXT_PUBLIC_SYNCFUSION_LICENSE_KEY is not set: Syncfusion components will show a license banner.')
}

export default function SyncfusionLicense() {
    return null
}
