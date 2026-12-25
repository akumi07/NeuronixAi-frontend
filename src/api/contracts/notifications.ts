import { z } from 'zod'

export const notification = z.object({
  id: z.number(),
  type: z.string(),
  subjectId: z.number().nullish(),
  subjectName: z.string(),
  createdAt: z.string(),
  read: z.boolean(),
})
export type Notification = z.infer<typeof notification>
export const notificationList = z.array(notification)
export const unreadCount = z.object({ unread: z.number() })
/** Notification type → on or off. */
export const notificationPreferences = z.record(z.string(), z.boolean())
export type NotificationPreferences = z.infer<typeof notificationPreferences>
