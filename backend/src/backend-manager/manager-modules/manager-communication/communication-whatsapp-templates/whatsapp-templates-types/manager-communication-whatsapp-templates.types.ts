// RESPONSIBILITY: Internal TypeScript contracts for WhatsApp templates actor scope, rows, and test dispatch result.
// FLOW: controllers | services | repositories | mappers -> manager-communication-whatsapp-templates.types.ts

import type { ManagerWhatsappTemplateDispatchMode } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-constants/manager-communication-whatsapp-templates.constants.js';

export interface ManagerWhatsappTemplatesActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerWhatsappTemplatesListFilters {
  readonly category?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerWhatsappTemplateRow {
  readonly id: string;
  readonly templateKey: string;
  readonly title: string;
  readonly category: string | null;
  readonly icon: string | null;
  readonly body: string;
  readonly triggerEvent: string | null;
  readonly dispatchMode: ManagerWhatsappTemplateDispatchMode | string;
  readonly revision: number;
}

export interface ManagerWhatsappTemplateUpdateInput {
  readonly body: string;
  readonly title?: string;
  readonly dispatchMode?: ManagerWhatsappTemplateDispatchMode;
  readonly expectedRevision: number;
}

export interface ManagerWhatsappTemplateTestResult {
  readonly logId: string;
  readonly templateId: string;
  readonly phone: string;
  readonly message: string;
  readonly status: 'QUEUED';
  readonly providerStatus: 'NOT_CONFIGURED' | 'QUEUED';
}
