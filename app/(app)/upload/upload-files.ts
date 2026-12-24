import { markFailed, markProcessing, trackUpload, uploadSessionSignal } from '@/lib/uploads'
import { signUpload, type UploadSignature } from './actions'

// The API enforces both limits; checking here saves the user a pointless upload.
const MAX_FILE_MB = 20
export const ACCEPTED_FILES = '.pdf'

/** Posts the file straight to Cloudinary: it never goes through this app's server. */
async function sendToCloudinary(file: File, { upload_url, fields }: UploadSignature, signal: AbortSignal) {
    const form = new FormData()
    for (const [name, value] of Object.entries(fields)) form.append(name, String(value))
    form.append('file', file)

    const res = await fetch(upload_url, { method: 'POST', body: form, signal })
    if (res.ok) return
    const body = await res.json().catch(() => null)
    throw new Error(body?.error?.message ?? `Cloudinary rejected the upload (${res.status}).`)
}

/**
 * Uploads the files one by one, each with its own signature, and tracks them in lib/uploads.ts.
 * Returns why files were refused before their upload started; later failures show on the upload itself.
 */
export async function uploadFiles(files: File[], folder?: string): Promise<string[]> {
    const signal = uploadSessionSignal()
    const errors: string[] = []

    for (const file of files) {
        if (!file.name.toLowerCase().endsWith(ACCEPTED_FILES)) {
            errors.push(`"${file.name}": only PDF files can be uploaded.`)
            continue
        }
        if (file.size > MAX_FILE_MB * 1024 * 1024) {
            errors.push(`"${file.name}": files can be at most ${MAX_FILE_MB} MB.`)
            continue
        }

        const signature = await signUpload(file.name, folder).catch(() => null)
        if (signal.aborted) return []
        if (!signature?.ok) {
            errors.push(`"${file.name}": ${signature?.message ?? 'the server could not be reached.'}`)
            continue
        }

        const id = String(signature.data.fields.public_id)
        trackUpload(id, file.name, folder)
        try {
            await sendToCloudinary(file, signature.data, signal)
            markProcessing(id)
        } catch (e) {
            if (signal.aborted) return []
            markFailed(id, e instanceof Error ? e.message : String(e))
        }
    }

    return errors
}
