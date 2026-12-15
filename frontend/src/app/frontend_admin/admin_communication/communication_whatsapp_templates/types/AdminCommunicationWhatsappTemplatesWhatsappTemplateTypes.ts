/** Data shape for the Communication-owned WhatsApp template. */
export interface AdminCommunicationWhatsappTemplate {
  id: AdminCommunicationWhatsappTemplateId | `custom_${string}` | string;
  templateKey?: string;
  labelKey: AdminCommunicationWhatsappTemplateLabelKey | string;
  customTitle?: string;
  icon: string;
  body: string;
  category?: string;
  triggerEvent?: string;
  dispatchMode?: 'auto_api_single' | 'manual_free_web';
}

export type AdminCommunicationWhatsappTemplateId = 'welcome' | 'fee_reminder' | 'renewal' | 'receipt' | 'notice' | 'absentee' | 'ptp';
export type AdminCommunicationWhatsappTemplateLabelKey = 'WHATSAPP_TEMPLATE_WELCOME' | 'WHATSAPP_TEMPLATE_FEE_REMINDER' | 'WHATSAPP_TEMPLATE_RENEWAL' | 'WHATSAPP_TEMPLATE_RECEIPT' | 'WHATSAPP_TEMPLATE_NOTICE' | 'WHATSAPP_TEMPLATE_ABSENTEE' | 'WHATSAPP_TEMPLATE_PTP';
