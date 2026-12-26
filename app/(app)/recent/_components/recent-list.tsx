import { unstable_rethrow } from 'next/navigation'
import { ApiError } from '@/lib/api'
import { verifySession } from '@/lib/dal'
import { fileTypeOf } from '@/lib/file-types'
import { getRecentFiles, type FileUser, type RecentFile } from '@/lib/files'
import { filtersHref, type RecentFilters } from '../filters'
import RecentTable, { type RecentRow } from './recent-table'

export default async function RecentList({ filters }: { filters: RecentFilters }) {
    await verifySession()

    const { myFiles, sharedWithMe } = filters
    // The API has no "neither" filter.
    if (!myFiles && !sharedWithMe) {
        return <p>Tick &quot;My Files&quot;, &quot;Shared with me&quot;, or both to see files.</p>
    }

    const ownership = myFiles && sharedWithMe ? undefined : myFiles ? 'own' : 'shared'
    let files: RecentFile[]
    try {
        files = await getRecentFiles(ownership)
    } catch (e) {
        unstable_rethrow(e) // Next.js's own errors, such as the redirect of an expired session.
        console.error('Could not load the recent files.', e)
        const reason = e instanceof ApiError ? e.message : 'The server could not be reached.'
        return <p role="alert" className="text-danger">Could not load your recent files: {reason}</p>
    }

    if (files.length === 0) {
        return ownership
            ? <p>No recent files match these filters.</p>
            : <p>No recent files yet. Files you open or share, and files shared with you, show up here.</p>
    }

    // The key clears the table's error message when the filters change.
    return <RecentTable key={filtersHref(filters)} rows={files.map(toRow)} />
}

function toRow(file: RecentFile): RecentRow {
    const isOwn = 'folder_id' in file
    return {
        id: file.id,
        name: file.original_filename,
        fileType: fileTypeOf(file),
        owner: isOwn ? null : fullName(file.owner),
        activityAt: file.last_activity?.at ?? file.last_accessed_at,
        activity: describeActivity(file, isOwn),
    }
}

function describeActivity({ last_activity: activity }: RecentFile, isOwn: boolean): string {
    if (!activity || activity.type === 'opened') return 'Opened'

    const sharedWith = activity.shared_with && fullName(activity.shared_with)
    if (activity.type === 'unshared') return sharedWith ? `You removed ${sharedWith}'s access` : 'You removed access'
    if (!isOwn) return `Shared with you by ${fullName(activity.user)}`
    return sharedWith ? `You shared it with ${sharedWith}` : 'You shared it'
}

function fullName({ first_name, last_name }: FileUser): string {
    return [first_name, last_name].filter(Boolean).join(' ')
}
