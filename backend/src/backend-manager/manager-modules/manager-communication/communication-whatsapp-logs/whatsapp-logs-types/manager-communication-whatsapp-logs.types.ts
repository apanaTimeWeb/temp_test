// RESPONSIBILITY: Internal TypeScript contracts for WhatsApp logs repository, actor context, and CSV export.
// FLOW: controllers | services | repositories | mappers -> manager-communication-whatsapp-logs.types.ts

import type { ManagerWhatsappLogStatus } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';

export interface ManagerWhatsappLogsActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerWhatsappLogsListFilters {
  readonly branchId?: string;
  readonly status?: ManagerWhatsappLogStatus;
  readonly messageType?: string;
  readonly dispatchMode?: string;
  readonly dateFrom?: string;
  readonly dateTo?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerWhatsappLogRow {
  readonly id: string;
  readonly branchId: string;
  readonly memberId: string | null;
  readonly studentName: string | null;
  readonly templateId: string | null;
  readonly recipientPhone: string;
  readonly status: ManagerWhatsappLogStatus | string;
  readonly messageType: string | null;
  readonly dispatchMode: string | null;
  readonly messageContent: string | null;
  readonly errorMessage: string | null;
  readonly providerMessageId: string | null;
  readonly revision: number;
  readonly createdAt: string;
}

export interface ManagerWhatsappLogsCsvResult {
  readonly filename: string;
  readonly csv: string;
  readonly count: number;
  readonly totalMatching?: number;
  readonly truncated?: boolean;
}

export interface ManagerWhatsappLogSourceRow {
  readonly id: string;
  readonly branch_id: string;
  readonly member_id: string | null;
  readonly template_id: string | null;
  readonly recipient_phone: string;
  readonly status: string;
  readonly message_type: string | null;
  readonly dispatch_mode: string | null;
  readonly message_content: string | null;
  readonly revision: number;
}
