'use server'

import { attempt, type Result } from '@/lib/action-result'
import { api } from '@/lib/api'
import { getSubfolders, type FolderOption } from '@/lib/folders'

export type UploadSignature = {
    upload_url: string
    /** Posted to Cloudinary with the file, unchanged: they are all signed. */
    fields: Record<string, string | number>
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
