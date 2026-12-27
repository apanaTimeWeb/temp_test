// RESPONSIBILITY: Domain contract for manager WhatsApp delivery logs.
// FLOW: controllers | services | repositories | mappers -> manager-communication-whatsapp-logs.domain.ts

import type { ManagerWhatsappLogStatus } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';

export interface ManagerWhatsappLogDomain {
  readonly id: string;
  readonly branchId: string;
  readonly memberId: string | null;
  readonly studentName: string | null;
  readonly templateId: string | null;
  readonly recipientPhone: string;
  readonly status: ManagerWhatsappLogStatus | string;
  readonly messageType: string;
  readonly dispatchMode: string;
  readonly messageContent: string;
  readonly errorMessage: string | null;
  readonly providerMessageId: string | null;
  readonly providerStatus?: 'NOT_CONFIGURED' | 'QUEUED';
  readonly revision: number;
  readonly createdAt: string;
}
