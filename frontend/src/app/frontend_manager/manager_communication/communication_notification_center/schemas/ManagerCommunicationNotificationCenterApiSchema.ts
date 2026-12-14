import { z } from 'zod';

const RawNotificationSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  title: z.string().optional().default(''),
  message: z.string().optional(),
  body: z.string().optional(),
  desc: z.string().optional(),
  createdAt: z.string().optional(),
  time: z.string().optional(),
  category: z.string().optional().default('General'),
  isRead: z.boolean().optional().default(false),
  channel: z.string().optional().default('WhatsApp'),
  recipient: z.string().optional().default(''),
  status: z.string().optional().default('Sent'),
}).passthrough();

const RawMemberOptionSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  memberCode: z.union([z.string(), z.number()]).optional(),
  name: z.string().optional().default('Member'),
  phone: z.string().optional().default(''),
  seatCode: z.string().optional(),
  seat: z.string().optional(),
  status: z.string().optional().default('Active'),
}).passthrough();

export const ManagerNotificationItemSchema = RawNotificationSchema;

export const ManagerNotificationsListSchema = z
  .union([
    z.array(RawNotificationSchema),
    z.object({ items: z.array(RawNotificationSchema) }).passthrough(),
  ])
  .transform((payload) => (Array.isArray(payload) ? payload : payload.items));

export const ManagerNotificationsClearAllSchema = z.object({
  cleared: z.boolean().optional().default(true),
}).passthrough();

export const ManagerNotificationMembersListSchema = z
  .union([
    z.array(RawMemberOptionSchema),
    z.object({ items: z.array(RawMemberOptionSchema) }).passthrough(),
  ])
  .transform((payload) => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row) => ({
      id: String(row.memberCode ?? row.id ?? ''),
      name: row.name,
      phone: row.phone,
      seat: row.seatCode ?? row.seat,
      status: row.status,
    }));
  });

export type ManagerNotificationRawRecord = z.infer<typeof RawNotificationSchema>;
export type ManagerNotificationsClearAllResult = z.infer<typeof ManagerNotificationsClearAllSchema>;
