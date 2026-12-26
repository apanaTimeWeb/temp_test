// RESPONSIBILITY: Domain contracts for manager WhatsApp templates and rendered previews.
// FLOW: controllers | services | repositories | mappers -> manager-communication-whatsapp-templates.domain.ts

import type { ManagerWhatsappTemplateDispatchMode } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-constants/manager-communication-whatsapp-templates.constants.js';

export interface ManagerWhatsappTemplateDomain {
  readonly id: string;
  readonly templateKey: string;
  readonly title: string;
  readonly category: string;
  readonly icon: string | null;
  readonly body: string;
  readonly triggerEvent: string | null;
  readonly dispatchMode: ManagerWhatsappTemplateDispatchMode | string;
  readonly placeholders?: readonly string[];
  readonly revision: number;
}

export interface ManagerWhatsappTemplatePreviewDomain extends ManagerWhatsappTemplateDomain {
  readonly renderedPreview: string;
}
