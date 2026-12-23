import type {
  ManagerSettingsHelpSupportAnnouncement,
  ManagerSettingsHelpSupportTicket,
} from '@/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportTypes';
import { z } from 'zod';

const RawTicketMessageSchema = z.object({
  id: z.string().optional().default(''),
  sender: z.string().optional().default('Support Team'),
  role: z.enum(['tenant_admin', 'support_agent', 'system']).optional().default('support_agent'),
  timestamp: z.string().optional().default(''),
  text: z.string().optional().default(''),
}).passthrough();

const RawTicketSchema = z.object({
  id: z.string(),
  ticketCode: z.string().optional(),
  branchId: z.string().optional(),
  subject: z.string().optional().default(''),
  description: z.string().optional(),
  category: z.string().optional().default('General'),
  priority: z.string().optional().default('Medium'),
  status: z.string().optional().default('Open'),
  date: z.string().optional(),
  createdAt: z.string().optional(),
  repliesCount: z.number().optional(),
  messages: z.array(RawTicketMessageSchema).optional(),
  resolutionNotes: z.string().nullable().optional(),
  attachmentName: z.string().nullable().optional(),
  attachmentMime: z.string().nullable().optional(),
  attachmentSizeBytes: z.number().nullable().optional(),
}).passthrough();

const RawAnnouncementSchema = z.object({
  id: z.string(),
  tagKey: z.string().optional(),
  colorClass: z.string().optional().default(''),
  date: z.string().optional(),
  createdAt: z.string().optional(),
  titleKey: z.string().optional(),
  title: z.string().optional(),
  descriptionKey: z.string().optional(),
  message: z.string().optional(),
  priority: z.string().optional(),
}).passthrough();

function normalizeTicketPriority(raw: string): 'High' | 'Medium' | 'Low' {
  const lower = raw.trim().toLowerCase();
  if (lower === 'high' || lower === 'urgent') return 'High';
  if (lower === 'low') return 'Low';
  return 'Medium';
}

function normalizeTicketStatus(raw: string): 'Open' | 'In Progress' | 'Resolved' | 'Closed' {
  const lower = raw.trim().toLowerCase().replace(/_/g, ' ');
  if (lower === 'closed') return 'Closed';
  if (lower === 'resolved') return 'Resolved';
  if (lower === 'in progress') return 'In Progress';
  return 'Open';
}

export const ManagerSettingsHelpSupportTicketsListSchema = z
  .union([
    z.array(RawTicketSchema),
    z.object({ items: z.array(RawTicketSchema) }).passthrough(),
  ])
  .transform((payload): ManagerSettingsHelpSupportTicket[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((r) => ({
      id: r.ticketCode ?? r.id,
      ...(r.id ? { backendId: r.id } : {}),
      ...(r.branchId ? { branchId: r.branchId } : {}),
      subject: r.subject,
      ...(r.description ? { description: r.description } : {}),
      category: r.category,
      priority: normalizeTicketPriority(r.priority),
      status: normalizeTicketStatus(r.status),
      date: r.date ?? String(r.createdAt ?? '').slice(0, 10),
      repliesCount: Number(r.repliesCount ?? 0),
      messages: (r.messages ?? []).filter((m) => m.text.trim().length > 0),
      resolutionNotes: r.resolutionNotes ?? null,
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
      tagKey: r.tagKey ?? r.priority ?? 'Notice',
      colorClass: r.colorClass,
      date: r.date ?? String(r.createdAt ?? '').slice(0, 10),
      titleKey: r.titleKey ?? r.title ?? '',
      descriptionKey: r.descriptionKey ?? r.message ?? '',
    }));
  });

export const ManagerSettingsHelpSupportTicketCreateResponseSchema = z
  .object({
    id: z.string().optional(),
    ticketCode: z.string().optional(),
    ticketNumber: z.string().optional(),
    attachmentName: z.string().nullable().optional(),
  })
  .passthrough();

export const ManagerSettingsHelpSupportSystemStatusSchema = z
  .object({
    databaseConnected: z.boolean(),
    serverTimeUtc: z.string(),
    services: z
      .array(
        z.object({
          name: z.string(),
          status: z.string(),
        }),
      )
      .default([]),
  })
  .passthrough();
