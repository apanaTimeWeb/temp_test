// RESPONSIBILITY: Internal SQL row, filter, write, audit, and outbox types for WhatsApp logs.
// FLOW: mappers | repositories | services -> admin-communication-whatsapp-logs.types.ts

import type { AdminWhatsappDeliveryStatusType } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.js';

export interface AdminWhatsappLogSqlRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly member_id: string | null;
  readonly student_name?: string | null;
  readonly template_id: string | null;
  readonly recipient_phone: string;
  readonly status: string;
  readonly message_type: string | null;
  readonly dispatch_mode: string | null;
  readonly message_content: string | null;
  readonly error_message: string | null;
  readonly provider_message_id: string | null;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

export interface AdminWhatsappLogListFilter {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly status?: AdminWhatsappDeliveryStatusType;
  readonly messageType?: string;
  readonly dispatchMode?: string;
  readonly dateFrom?: string;
  readonly dateTo?: string;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
}

export interface AdminWhatsappLogCreateInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly memberId: string | null;
  readonly templateId: string | null;
  readonly recipientPhone: string;
  readonly status: AdminWhatsappDeliveryStatusType;
  readonly messageType: string | null;
  readonly dispatchMode: string | null;
  readonly messageContent: string | null;
  readonly providerMessageId: string | null;
}

export interface AdminWhatsappLogAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
}

export interface AdminWhatsappLogOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}
