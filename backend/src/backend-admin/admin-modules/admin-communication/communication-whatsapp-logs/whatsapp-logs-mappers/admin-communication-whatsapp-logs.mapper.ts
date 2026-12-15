// RESPONSIBILITY: Pure mapper transforming admin_whatsapp_logs rows to domain model.
// FLOW: AdminCommunicationWhatsappLogsRepository -> admin-communication-whatsapp-logs.mapper.ts -> mapped output

import type {
  AdminCommunicationWhatsappLogDomain,
  AdminWhatsappDeliveryStatusType,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.js';

export interface AdminWhatsappLogSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  branch_name?: string | null;
  member_id: string | null;
  student_name?: string | null;
  template_id: string | null;
  recipient_phone: string;
  status: string;
  message_type: string | null;
  dispatch_mode: string | null;
  message_content: string | null;
  error_message: string | null;
  provider_message_id: string | null;
  created_at: Date | string;
  updated_at: Date | string;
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
