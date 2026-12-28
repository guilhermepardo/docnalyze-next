import 'server-only'
import { api } from './api'

type NotificationBase = {
    id: string
    /** Who shared the file or wrote the comment. */
    actor: { id: string, first_name: string, last_name: string }
    file: { id: string, original_filename: string }
    /** ISO 8601. */
    created_at: string
    /** Null while unread. */
    read_at: string | null
}

export type Notification = NotificationBase & (
    | { type: 'file_shared', comment: null }
    /** `parent_id` is the comment it replies to; null for a main comment. */
    | { type: 'file_commented', comment: { id: string, parent_id: string | null, excerpt: string } }
)

export type NotificationList = {
    /** One page of at most 5, newest first. */
    notifications: Notification[]
    /** Whether there are older ones. */
    has_more: boolean
    /** Of all of them, listed or not. */
    unread_count: number
}

/** The latest ones, or the ones right before the notification with the ID `before`. */
export async function getNotifications(before?: string): Promise<NotificationList> {
    return api.get<NotificationList>('/notifications', { before })
}

export async function readNotification(id: string): Promise<void> {
    await api.patch(`/notifications/${encodeURIComponent(id)}/read`)
}

export async function readAllNotifications(): Promise<void> {
    await api.post('/notifications/read')
}
