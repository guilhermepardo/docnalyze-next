import { getOptionalUserId } from '@/lib/dal'
import UserChannel from './user-channel'

/**
 * Connects a signed-in visitor to their private channel. Signing in or out re-renders the root
 * layout, which mounts or unmounts it. Reads the session, so it must render inside <Suspense>.
 */
export default async function Realtime() {
    const userId = await getOptionalUserId()
    return userId && <UserChannel userId={userId} />
}
