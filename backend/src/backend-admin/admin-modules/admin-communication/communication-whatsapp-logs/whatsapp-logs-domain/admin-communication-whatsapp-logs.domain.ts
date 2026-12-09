// RESPONSIBILITY: Pure domain model for WhatsApp dispatch logs.
export type AdminWhatsappDeliveryStatusType = 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED';

export interface AdminCommunicationWhatsappLogDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly memberId: string | null;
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
