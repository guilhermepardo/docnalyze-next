/** A pulsing placeholder for content that is loading; its size comes from `className`. */
export default function Skeleton({ className }: { className: string }) {
    return <span className={`block rounded bg-border motion-safe:animate-pulse ${className}`} />
}
