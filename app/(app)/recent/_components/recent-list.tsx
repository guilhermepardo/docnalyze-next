import { unstable_rethrow } from 'next/navigation'
import { ApiError } from '@/lib/api'
import { verifySession } from '@/lib/dal'
import { getRecentFiles, type RecentFile } from '@/lib/files'
import { fullName } from '@/lib/user-names'
import { filtersHref, type RecentFilters } from '../filters'
import RecentTable, { type RecentRow } from './recent-table'

export default async function RecentList({ filters }: { filters: RecentFilters }) {
    const { userId } = await verifySession()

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

    return <RecentTable rows={files.map((file) => toRow(file, userId))} from={filtersHref(filters)} />
}

function toRow(file: RecentFile, userId: string): RecentRow {
    const isOwn = 'folder_id' in file
    return {
        id: file.id,
        name: file.original_filename,
        owner: isOwn ? null : fullName(file.owner),
        activityAt: file.last_activity?.at ?? file.last_accessed_at,
        activity: describeActivity(file, isOwn, userId),
    }
}

function describeActivity({ last_activity: activity }: RecentFile, isOwn: boolean, userId: string): string {
    if (!activity) return 'Opened'

    const actor = activity.user.id === userId ? 'You' : fullName(activity.user)
    if (activity.type === 'opened') return `${actor} opened it`
    if (activity.type === 'commented') return `${actor} commented`

    const sharedWith = activity.shared_with && fullName(activity.shared_with)
    if (activity.type === 'unshared') return sharedWith ? `You removed ${sharedWith}'s access` : 'You removed access'
    if (!isOwn) return `Shared with you by ${fullName(activity.user)}`
    return sharedWith ? `You shared it with ${sharedWith}` : 'You shared it'
}
