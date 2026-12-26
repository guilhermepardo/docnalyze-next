'use client'

import { useSyncExternalStore } from 'react'

const FORMAT: Intl.DateTimeFormatOptions = {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}

const subscribe = () => () => {}

/** dd/MM/yyyy HH:mm in the visitor's time zone, which the server does not know: its HTML leaves the text out. */
export default function LocalDateTime({ iso }: { iso: string }) {
    const text = useSyncExternalStore(
        subscribe,
        () => new Date(iso).toLocaleString('en-GB', FORMAT).replace(',', ''),
        () => '',
    )
    return <time dateTime={iso}>{text}</time>
}
