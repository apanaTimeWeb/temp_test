// RESPONSIBILITY: Domain contracts for manager WhatsApp templates and previews.
// FLOW: ManagerCommunicationWhatsappTemplatesQueryController | ManagerCommunicationWhatsappTemplatesRepository | ManagerCommunicationWhatsappTemplatesService -> manager-communication-whatsapp-templates.domain.ts

export interface ManagerWhatsappTemplateDomain {
  id: string;
  templateKey: string;
  title: string;
  category: string;
  icon: string | null;
  body: string;
  triggerEvent: string | null;
  dispatchMode: string;
}

export interface ManagerWhatsappTemplatePreviewDomain extends ManagerWhatsappTemplateDomain {
  renderedPreview: string;
}
