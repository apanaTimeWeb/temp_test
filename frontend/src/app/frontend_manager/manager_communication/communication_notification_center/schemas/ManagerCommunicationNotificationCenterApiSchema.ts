import { z } from 'zod';

const RawNotificationSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  branchId: z.string().optional().nullable(),
  title: z.string().optional().nullable().default(''),
  message: z.string().optional().nullable(),
  body: z.string().optional().nullable(),
  desc: z.string().optional().nullable(),
  createdAt: z.string().optional().nullable(),
  time: z.string().optional().nullable(),
  category: z.string().optional().nullable().default('General'),
  priority: z.string().optional().nullable(),
  icon: z.string().optional().nullable(),
  actionLink: z.string().optional().nullable(),
  isRead: z.boolean().optional().default(false),
  channel: z.string().optional().nullable().default('In-App'),
  recipient: z.string().optional().nullable().default(''),
  status: z.string().optional().nullable().default('Queued'),
  revision: z.number().int().min(0).optional(),
  targetRoles: z.array(z.string()).nullable().optional(),
  recipientCount: z.number().int().min(0).optional(),
}).strict();

const RawMemberOptionSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  memberCode: z.union([z.string(), z.number()]).optional().nullable(),
  name: z.string().optional().default('Member'),
  phone: z.string().optional().nullable().default(''),
  email: z.string().optional().nullable(),
  hasPhone: z.boolean().optional(),
  hasEmail: z.boolean().optional(),
  seatCode: z.string().optional().nullable(),
  seat: z.string().optional().nullable(),
  status: z.string().optional().default('Active'),
}).strict();

export const ManagerNotificationItemSchema = RawNotificationSchema;

export const ManagerNotificationsListSchema = z
  .union([
    z.array(RawNotificationSchema),
    z.object({ items: z.array(RawNotificationSchema) }).strict(),
  ])
  .transform((payload) => (Array.isArray(payload) ? payload : payload.items));

export const ManagerNotificationsClearAllSchema = z.object({
  cleared: z.boolean().optional().default(true),
  affectedCount: z.coerce.number().optional(),
}).strict();

export const ManagerNotificationDismissSchema = z.object({
  deleted: z.boolean().optional().default(true),
  id: z.union([z.string(), z.number()]).optional(),
}).strict();

export const ManagerNotificationMembersListSchema = z
  .union([
    z.array(RawMemberOptionSchema),
    z.object({ items: z.array(RawMemberOptionSchema) }).strict(),
  ])
  .transform((payload) => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row) => ({
      id: String(row.id ?? row.memberCode ?? ''),
      ...(row.memberCode ? { memberCode: String(row.memberCode) } : {}),
      name: row.name,
      phone: row.phone ?? '',
      ...(row.email ? { email: row.email } : {}),
      ...(typeof row.hasPhone === 'boolean' ? { hasPhone: row.hasPhone } : {}),
      ...(typeof row.hasEmail === 'boolean' ? { hasEmail: row.hasEmail } : {}),
      seat: row.seatCode ?? row.seat ?? undefined,
      status: row.status,
    }));
  });

const RawQuickTemplateSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  templateKey: z.string().optional().default(''),
  title: z.string().min(1),
  category: z.string().optional().nullable().default('Manual member notification'),
  icon: z.string().optional().nullable(),
  body: z.string().default(''),
  dispatchMode: z.string().optional().nullable(),
}).strict();

export const ManagerNotificationQuickTemplatesListSchema = z
  .union([
    z.array(RawQuickTemplateSchema),
    z.object({ items: z.array(RawQuickTemplateSchema) }).strict(),
  ])
  .transform((payload) => (Array.isArray(payload) ? payload : payload.items));

export type ManagerNotificationRawRecord = z.infer<typeof RawNotificationSchema>;
export type ManagerNotificationsClearAllResult = z.infer<typeof ManagerNotificationsClearAllSchema>;
export type ManagerNotificationDismissResult = z.infer<typeof ManagerNotificationDismissSchema>;
export type ManagerNotificationQuickTemplateRecord = z.infer<typeof RawQuickTemplateSchema>;
