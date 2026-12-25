// RESPONSIBILITY: Pure domain model for WhatsApp message templates.
// FLOW: AdminCommunicationWhatsappTemplateCreateDto | AdminCommunicationWhatsappTemplatesCommandController | AdminCommunicationWhatsappTemplatesQueryController | AdminCommunicationWhatsappTemplatesRepository | +2 more -> admin-communication-whatsapp-templates.domain.ts

export type AdminWhatsappDispatchModeType = 'AUTO_API_SINGLE' | 'MANUAL_FREE_WEB';

export interface AdminCommunicationWhatsappTemplateDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly templateKey: string;
  readonly title: string;
  readonly category: string | null;
  readonly icon: string | null;
  readonly body: string;
  readonly triggerEvent: string | null;
  readonly dispatchMode: AdminWhatsappDispatchModeType;
  readonly placeholders?: readonly string[];
  readonly revision?: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}
