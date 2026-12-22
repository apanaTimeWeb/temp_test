// RESPONSIBILITY: Pure mapper transforming admin_whatsapp_logs rows with masking, date checks, and LIKE escaping.
// FLOW: repositories | services -> admin-communication-whatsapp-logs.mapper.ts -> domain model

import { ADMIN_WA_LOGS_DATE_RE } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-constants/admin-communication-whatsapp-logs.constants.js';

import type {
  AdminCommunicationWhatsappLogDomain,
  AdminWhatsappDeliveryStatusType,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.js';
import type { AdminWhatsappLogSqlRow } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-types/admin-communication-whatsapp-logs.types.js';

export function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

export function isValidCalendarDate(value: string): boolean {
  if (!ADMIN_WA_LOGS_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Redacts phone number keeping only last 4 digits for audit/outbox payloads. */
export function maskPhoneForAudit(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length <= 4) return '****';
  return `***${digits.slice(-4)}`;
}

export function mapAdminWhatsappLogRow(row: AdminWhatsappLogSqlRow): AdminCommunicationWhatsappLogDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    branchName: row.branch_name ?? null,
    memberId: row.member_id,
    studentName: row.student_name ?? null,
    templateId: row.template_id,
    recipientPhone: row.recipient_phone,
    status: row.status as AdminWhatsappDeliveryStatusType,
    messageType: row.message_type,
    dispatchMode: row.dispatch_mode,
    messageContent: row.message_content,
    errorMessage: row.error_message,
    providerMessageId: row.provider_message_id,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}
