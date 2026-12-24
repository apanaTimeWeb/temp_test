// RESPONSIBILITY: Zod validation schemas, IST business-date resolver, and priority/link mapping helpers for communication-notices.
// FLOW: SuperadminCommunicationNoticesService | sync helpers -> superadmin-communication-notices-record.schema.ts

import { z } from 'zod';

import { validateNoticeDate } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-metadata.domain.js';
import type {
  CommunicationNoticePriority,
  CommunicationNoticeTargetRole,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-types/superadmin-communication-notices-record.types.js';

export const NOTICE_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const NOTICE_DEFAULT_CATEGORY = 'Operational Bulletin';
export const NOTICE_DEFAULT_PRIORITY: CommunicationNoticePriority = 'STANDARD';

function isStrictIsoCalendarDate(value: string): boolean {
  try {
    validateNoticeDate(value);
    return true;
  } catch {
    return false;
  }
}

export const NoticeAudienceScopeSchema = z.enum(['ALL_LIBRARIES', 'SPECIFIC_LIBRARIES']);
export const NoticeTargetRoleSchema = z.enum(['ADMIN', 'MANAGER']);
export const NoticeDeliveryChannelSchema = z.enum(['IN_APP', 'WHATSAPP']);
export const NoticePrioritySchema = z.enum(['STANDARD', 'URGENT', 'EMERGENCY']);

export const SuperadminCommunicationNoticeCreateSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    message: z.string().trim().min(5).max(4000),
    validTill: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine(isStrictIsoCalendarDate, { message: 'validTill must be a valid calendar YYYY-MM-DD date' }),
    priority: NoticePrioritySchema.default(NOTICE_DEFAULT_PRIORITY),
    category: z.string().trim().min(2).max(60).default(NOTICE_DEFAULT_CATEGORY),
    targetLibrariesCount: z.coerce.number().int().min(1).default(1),
    audienceScope: NoticeAudienceScopeSchema.default('ALL_LIBRARIES'),
    targetLibraryIds: z.array(z.string().uuid()).max(200).default([]),
    targetRoles: z.array(NoticeTargetRoleSchema).min(1).default(['ADMIN', 'MANAGER']),
    deliveryChannels: z.array(NoticeDeliveryChannelSchema).min(1).default(['IN_APP']),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.audienceScope === 'SPECIFIC_LIBRARIES' && data.targetLibraryIds.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetLibraryIds'],
        message: 'Select at least one target library when audienceScope is SPECIFIC_LIBRARIES',
      });
    }
  });

export const SuperadminCommunicationNoticeUpdateSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    message: z.string().trim().min(5).max(4000).optional(),
    validTill: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine(isStrictIsoCalendarDate, { message: 'validTill must be a valid calendar YYYY-MM-DD date' })
      .optional(),
    priority: NoticePrioritySchema.optional(),
    category: z.string().trim().min(2).max(60).optional(),
    targetLibrariesCount: z.coerce.number().int().min(1).optional(),
    audienceScope: NoticeAudienceScopeSchema.optional(),
    targetLibraryIds: z.array(z.string().uuid()).max(200).optional(),
    targetRoles: z.array(NoticeTargetRoleSchema).min(1).optional(),
    deliveryChannels: z.array(NoticeDeliveryChannelSchema).min(1).optional(),
  })
  .strict();

export function resolveNoticeBusinessDate(timeZone = NOTICE_DEFAULT_TIMEZONE, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: NOTICE_DEFAULT_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  }
}

export function resolveNoticeStatus(validTill: string, timeZone = NOTICE_DEFAULT_TIMEZONE): 'ACTIVE' | 'EXPIRED' {
  return validTill >= resolveNoticeBusinessDate(timeZone) ? 'ACTIVE' : 'EXPIRED';
}

export function formatNoticeValidationIssues(issues: readonly { path: PropertyKey[]; message: string }[]): string {
  const fields = issues.map((i) => i.path.join('.') || 'payload');
  return `Invalid communication notice fields: ${Array.from(new Set(fields)).join(', ')}`;
}

export function normalizeNoticePriority(raw: unknown): CommunicationNoticePriority {
  const upper = String(raw ?? '').trim().toUpperCase();
  if (upper === 'EMERGENCY') return 'EMERGENCY';
  if (upper === 'URGENT') return 'URGENT';
  return 'STANDARD';
}

export function mapNoticePriorityToBellPriority(priority: CommunicationNoticePriority): 'MEDIUM' | 'HIGH' | 'URGENT' {
  if (priority === 'EMERGENCY') return 'URGENT';
  if (priority === 'URGENT') return 'HIGH';
  return 'MEDIUM';
}

export function resolveNoticeBellIcon(priority: CommunicationNoticePriority): string {
  if (priority === 'EMERGENCY') return '🚨';
  if (priority === 'URGENT') return '⚠️';
  return '📢';
}

export function resolveNoticeBellActionLink(roles: readonly CommunicationNoticeTargetRole[]): string | null {
  const hasAdmin = roles.includes('ADMIN');
  const hasManager = roles.includes('MANAGER');
  if (hasAdmin && !hasManager) return '/admin/admin_communication/communication_notices';
  if (hasManager && !hasAdmin) return '/manager/manager_settings/settings_help_support';
  return null;
}
