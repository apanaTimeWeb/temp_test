import type {
  ManagerSettingsHelpSupportAnnouncement,
  ManagerSettingsHelpSupportTicket,
} from '@/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportTypes';
import { z } from 'zod';

const RawTicketSchema = z.object({
  id: z.string(),
  subject: z.string().optional().default(''),
  category: z.string().optional().default('General'),
  priority: z.enum(['High', 'Medium', 'Low']).optional().default('Medium'),
  status: z.enum(['Open', 'Closed']).optional().default('Open'),
  date: z.string().optional().default(''),
}).passthrough();

const RawAnnouncementSchema = z.object({
  id: z.string(),
  tagKey: z.string().optional().default(''),
  colorClass: z.string().optional().default(''),
  date: z.string().optional().default(''),
  titleKey: z.string().optional().default(''),
  descriptionKey: z.string().optional().default(''),
}).passthrough();

export const ManagerSettingsHelpSupportTicketsListSchema = z
  .union([
    z.array(RawTicketSchema),
    z.object({ items: z.array(RawTicketSchema) }).passthrough(),
  ])
  .transform((payload): ManagerSettingsHelpSupportTicket[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((r) => ({
      id: r.id,
      subject: r.subject,
      category: r.category,
      priority: r.priority,
      status: r.status,
      date: r.date,
    }));
  });

export const ManagerSettingsHelpSupportAnnouncementsListSchema = z
  .union([
    z.array(RawAnnouncementSchema),
    z.object({ items: z.array(RawAnnouncementSchema) }).passthrough(),
  ])
  .transform((payload): ManagerSettingsHelpSupportAnnouncement[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((r) => ({
      id: r.id,
      tagKey: r.tagKey,
      colorClass: r.colorClass,
      date: r.date,
      titleKey: r.titleKey,
      descriptionKey: r.descriptionKey,
    }));
  });

export const ManagerSettingsHelpSupportTicketCreateResponseSchema = z
  .object({
    ticketNumber: z.string().optional(),
  })
  .passthrough();
