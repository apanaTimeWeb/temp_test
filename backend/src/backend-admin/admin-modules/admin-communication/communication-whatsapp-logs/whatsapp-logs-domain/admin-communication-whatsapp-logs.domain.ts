// RESPONSIBILITY: Pure domain model for WhatsApp dispatch logs.
// FLOW: AdminCommunicationWhatsappLogCreateDto | AdminCommunicationWhatsappLogsCommandController | AdminCommunicationWhatsappLogsQueryController | AdminCommunicationWhatsappLogsRepository | +2 more -> admin-communication-whatsapp-logs.domain.ts

export type AdminWhatsappDeliveryStatusType = 'QUEUED' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';

export interface AdminCommunicationWhatsappLogDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly memberId: string | null;
  readonly studentName: string | null;
  readonly templateId: string | null;
  readonly recipientPhone: string;
  readonly status: AdminWhatsappDeliveryStatusType;
  readonly messageType: string | null;
  readonly dispatchMode: string | null;
  readonly messageContent: string | null;
  readonly errorMessage: string | null;
  readonly providerMessageId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AdminCommunicationWhatsappLogsSummaryDomain {
  readonly total: number;
  readonly delivered: number;
  readonly inTransit: number;
  readonly failed: number;
}
