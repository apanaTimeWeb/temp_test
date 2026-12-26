// RESPONSIBILITY: Pure domain-persistence mapper for manager-communication-whatsapp-logs (Rule 89).
// FLOW: repositories -> ManagerCommunicationWhatsappLogsMapper -> domain model

import type { ManagerWhatsappLogDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-domain/manager-communication-whatsapp-logs.domain.js';
import type { ManagerWhatsappLogRow } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-types/manager-communication-whatsapp-logs.types.js';

/** Redacts OTP codes, bearer tokens, and signed query strings from outbound message previews (Rule 43). */
export function redactSensitiveMessagePreview(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .replaceAll(/\b(otp|code|pin)\s*[:=-]?\s*\d{4,8}\b/gi, '$1: [REDACTED]')
    .replaceAll(/([?&](?:token|sig|signature|key|secret)=)[^&\s]+/gi, '$1[REDACTED]');
}

export class ManagerCommunicationWhatsappLogsMapper {
  static toDomain(row: ManagerWhatsappLogRow): ManagerWhatsappLogDomain {
    return {
      id: row.id,
      branchId: row.branchId,
      memberId: row.memberId ?? null,
      studentName: row.studentName ?? null,
      templateId: row.templateId ?? null,
      recipientPhone: row.recipientPhone,
      status: row.status,
      messageType: row.messageType ?? 'notice',
      dispatchMode: row.dispatchMode ?? 'UNKNOWN',
      messageContent: redactSensitiveMessagePreview(row.messageContent),
      errorMessage: row.errorMessage ?? null,
      providerMessageId: row.providerMessageId ?? null,
      revision: Number(row.revision ?? 0),
      createdAt: row.createdAt,
    };
  }

  static toEntity(domain: Partial<ManagerWhatsappLogDomain>): Record<string, unknown> {
    return {
      id: domain.id,
      branch_id: domain.branchId,
      member_id: domain.memberId ?? null,
      template_id: domain.templateId ?? null,
      recipient_phone: domain.recipientPhone,
      status: domain.status,
      message_type: domain.messageType ?? null,
      dispatch_mode: domain.dispatchMode ?? null,
      message_content: domain.messageContent ?? null,
      error_message: domain.errorMessage ?? null,
      provider_message_id: domain.providerMessageId ?? null,
      revision: domain.revision ?? 0,
    };
  }
}
