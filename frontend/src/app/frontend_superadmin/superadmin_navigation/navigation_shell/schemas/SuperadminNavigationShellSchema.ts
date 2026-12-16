// RESPONSIBILITY: Runtime Zod validation schemas for superadmin_navigation/navigation_shell API responses.
import { z } from 'zod';

export const NavigationShellDensitySchema = z.enum(['compact', 'comfortable']);

export const NavigationShellAlertSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  time: z.string(),
  tone: z.enum(['success', 'danger', 'primary', 'warning']),
  unread: z.boolean(),
  link: z.string().optional(),
});

export const NavigationShellContextSchema = z.object({
  actorId: z.string(),
  name: z.string(),
  email: z.string().optional().default(''),
  role: z.string().optional().default('SUPERADMIN'),
  status: z.string().optional().default('ACTIVE'),
  density: NavigationShellDensitySchema.default('comfortable'),
  unreadAlertsCount: z.number().int().min(0).default(0),
  alerts: z.array(NavigationShellAlertSchema).default([]),
});

export const NavigationShellAlertsListSchema = z.object({
  items: z.array(NavigationShellAlertSchema),
  unreadCount: z.number().int().min(0),
});

export const NavigationShellPreferencesSchema = z.object({
  actorId: z.string(),
  density: NavigationShellDensitySchema,
});

export const NavigationShellMarkReadSchema = z.object({
  id: z.string(),
  unread: z.literal(false),
});

export const NavigationShellMarkAllReadSchema = z.object({
  markedCount: z.number().int().min(0),
});

export const NavigationShellSignOutSchema = z.object({
  signedOut: z.literal(true),
});

export type NavigationShellContextPayload = z.infer<typeof NavigationShellContextSchema>;
export type NavigationShellAlertPayload = z.infer<typeof NavigationShellAlertSchema>;
export type NavigationShellAlertsListPayload = z.infer<typeof NavigationShellAlertsListSchema>;
