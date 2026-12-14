import { z } from 'zod';

/** Runtime Zod schema for a single manager header notification record. */
export const ManagerNavigationNotificationRawItemSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(String),
    title: z.string().optional().default(''),
    message: z.string().optional(),
    body: z.string().optional(),
    description: z.string().optional(),
    createdAt: z.string().optional(),
    time: z.string().optional(),
    category: z.string().optional(),
    priority: z.string().optional(),
    isRead: z.boolean().optional(),
    read: z.boolean().optional(),
    branchName: z.string().optional(),
    branch: z.string().optional(),
  })
  .passthrough();

/** Runtime Zod schema supporting either array or `{ items: [...] }` envelope data. */
export const ManagerNavigationNotificationsPayloadSchema = z.union([
  z.array(ManagerNavigationNotificationRawItemSchema),
  z.object({ items: z.array(ManagerNavigationNotificationRawItemSchema) }).passthrough(),
]);

export type ManagerNavigationNotificationRawItem = z.infer<typeof ManagerNavigationNotificationRawItemSchema>;
