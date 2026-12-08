// RESPONSIBILITY: Domain contracts for manager WhatsApp templates and previews.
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
