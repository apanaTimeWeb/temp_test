import type { AdminCommunicationWhatsappTemplate } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/types/AdminCommunicationWhatsappTemplatesWhatsappTemplateTypes';

/** Validates a phone number shape locally without attempting provider delivery. */
export function isAdminCommunicationPhoneNumberValid(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || !/^\+?[0-9().\s-]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

/** Resolves a display title for a WhatsApp template using custom title or i18n label key. */
export function resolveAdminWhatsappTemplateLabel(
  tmpl: AdminCommunicationWhatsappTemplate,
  t: (key: string) => string,
): string {
  const raw = tmpl as unknown as { title?: string; templateKey?: string };
  if (tmpl.customTitle?.trim()) return tmpl.customTitle.trim();
  if (raw.title?.trim()) return raw.title.trim();
  const key = tmpl.labelKey ?? raw.templateKey ?? '';
  if (!key) return 'Untitled Template';
  try {
    const translated = t(key);
    return translated && !translated.startsWith('ADMIN_COMMUNICATION') ? translated : key;
  } catch {
    return key;
  }
}

/** Replaces dynamic WhatsApp template placeholders with sample preview values. */
export function formatAdminWhatsappTemplatePreview(rawBody: string, libraryName: string): string {
  return rawBody
    .replace(/{name}/g, 'Rahul Sharma')
    .replace(/{amount}/g, '1,000')
    .replace(/{duedate}/g, '25-Apr-2026')
    .replace(/{planname}/g, 'Full Day Dedicated')
    .replace(/{libraryname}/g, () => libraryName)
    .replace(/{phone}/g, '+91 98765 43210')
    .replace(/{seat}/g, 'S-08');
}
