import { useSyncExternalStore } from 'react'

/**
 * The files uploaded in this tab since sign-in, each with its live status. Kept outside React:
 * uploads go on, and results keep arriving, while the user is on another page. Browser only.
 */

/**
 * - `uploading`: being sent to Cloudinary;
 * - `processing`: Cloudinary has it, waiting for its webhook to reach the API;
 * - `processed`: the API recorded the file;
 * - `rejected`: the API deleted it for breaking the upload policy (e.g. too large);
 * - `failed`: it never reached Cloudinary.
 */
export type UploadStatus = 'uploading' | 'processing' | 'processed' | 'rejected' | 'failed'

export type TrackedUpload = {
    /** The `public_id` the upload was signed with, which the API's broadcast names it by. */
    id: string
    name: string
    /** Relative to the user's root folder; undefined for the root folder. */
    folder?: string
    status: UploadStatus
    /** Why it was rejected or failed. */
    reason?: string
    /** The recorded file's ID, once processed. */
    fileId?: string
    /** Its result is late, or may have been missed while the WebSocket was down. */
    stalled?: boolean
}

/** Broadcast by the API on `private-users.{id}` as `file.upload`, once the upload webhook has run. */
export type UploadResult = {
    upload_id: string
    status: 'processed' | 'rejected'
    file: { id: string } | null
    reason: string | null
}

const STALLED_AFTER_MS = 60_000
const NO_UPLOADS: TrackedUpload[] = []

let uploads = NO_UPLOADS // newest first
let session = new AbortController()
const listeners = new Set<() => void>()

function set(next: TrackedUpload[]) {
    uploads = next
    listeners.forEach((listener) => listener())
}

function update(id: string, changes: Partial<TrackedUpload>, onlyFrom?: UploadStatus) {
    set(uploads.map((u) => (u.id === id && (!onlyFrom || u.status === onlyFrom) ? { ...u, ...changes } : u)))
}

function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
}

export function useUploads(): TrackedUpload[] {
    return useSyncExternalStore(subscribe, () => uploads, () => NO_UPLOADS)
}

/** Aborted when the user signs out, so the rest of a batch is never sent as someone else. */
export function uploadSessionSignal(): AbortSignal {
    return session.signal
}

export function trackUpload(id: string, name: string, folder?: string) {
    set([{ id, name, folder, status: 'uploading' }, ...uploads])
}

/** Cloudinary accepted the file. The API's result can arrive first, and is then kept. */
export function markProcessing(id: string) {
    update(id, { status: 'processing' }, 'uploading')
    setTimeout(() => update(id, { stalled: true }, 'processing'), STALLED_AFTER_MS)
}

export function markFailed(id: string, reason: string) {
    update(id, { status: 'failed', reason }, 'uploading')
}

export function applyUploadResult({ upload_id, status, file, reason }: UploadResult) {
    update(upload_id, { status, fileId: file?.id, reason: reason ?? undefined, stalled: false })
}

/** After a reconnection: results broadcast while the connection was down are lost. */
export function markProcessingStalled() {
    set(uploads.map((u) => (u.status === 'processing' ? { ...u, stalled: true } : u)))
}

/** Drops an upload from the list, once its file was deleted. */
export function forgetUpload(id: string) {
    set(uploads.filter((u) => u.id !== id))
}

/** Cancels what is being sent and forgets every upload, on sign-out. */
export function resetUploads() {
    session.abort()
    session = new AbortController()
    set(NO_UPLOADS)
}
