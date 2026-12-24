'use server'

import { api, ApiError } from '@/lib/api'
import { verifySession } from '@/lib/dal'
import { getSubfolders, type FolderOption } from '@/lib/folders'

/** Errors are returned, not thrown: Next.js hides the message of a thrown one in production. */
export type Result<T> = { ok: true; data: T } | { ok: false; message: string }

export type UploadSignature = {
    upload_url: string
    /** Posted to Cloudinary with the file, unchanged: they are all signed. */
    fields: Record<string, string | number>
}

async function attempt<T>(run: () => Promise<T>, messages: Record<number, string> = {}): Promise<Result<T>> {
    await verifySession()
    try {
        return { ok: true, data: await run() }
    } catch (e) {
        if (!(e instanceof ApiError)) throw e
        const validationError = Object.values(e.body.errors ?? {})[0]?.[0]
        return { ok: false, message: messages[e.status] ?? validationError ?? e.message }
    }
}

export async function listSubfolders(path?: string): Promise<Result<FolderOption[]>> {
    return attempt(() => getSubfolders(path))
}

/** Lets the browser upload this one file straight to Cloudinary, for the next 10 minutes. */
export async function signUpload(filename: string, folder?: string): Promise<Result<UploadSignature>> {
    return attempt(() => api.post<UploadSignature>('/files/upload-signature', { filename, folder }), {
        404: 'This folder no longer exists.',
        429: 'Too many upload attempts, try again in a minute.',
    })
}

export async function deleteFile(fileId: string): Promise<Result<void>> {
    return attempt(() => api.delete<void>(`/files/${encodeURIComponent(fileId)}`))
}
