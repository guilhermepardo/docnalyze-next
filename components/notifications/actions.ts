'use server'

import { attempt, type Result } from '@/lib/action-result'
import { getNotifications, readAllNotifications, readNotification, type NotificationList } from '@/lib/notifications'

export async function listNotifications(before?: string): Promise<Result<NotificationList>> {
    return attempt(() => getNotifications(before))
}

export async function markRead(id: string): Promise<Result<void>> {
    return attempt(() => readNotification(id))
}

export async function markAllRead(): Promise<Result<void>> {
    return attempt(readAllNotifications)
}
