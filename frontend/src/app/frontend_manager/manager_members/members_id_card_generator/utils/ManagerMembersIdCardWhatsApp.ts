// RESPONSIBILITY: Neutral WhatsApp phone normalizer (no hardcoded country code) for members_id_card_generator.

export function normalizeIdCardWhatsAppPhone(phone: string | null | undefined, defaultCountryCode?: string): string {
  let digits = (phone ?? '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length < 7 || digits.length > 15) return '';
  const cc = (defaultCountryCode ?? '').replace(/\D/g, '');
  return digits.length === 10 && cc ? `${cc}${digits}` : digits;
}

export function formatIdCardDisplayPhone(phone: string | null | undefined, defaultCountryCode?: string): string {
  const normalized = normalizeIdCardWhatsAppPhone(phone, defaultCountryCode);
  return normalized ? `+${normalized}` : 'No phone';
}

export function buildIdCardWhatsAppMessage(input: {
  name: string;
  orgLabel: string;
  smartId: string;
  branch?: string | null;
  shift?: string | null;
  seat?: string | null;
  locker?: string | null;
  plan?: string | null;
  status?: string | null;
  joined?: string | null;
  expiryDate?: string | null;
  helpdeskPhone?: string | null;
  footerNote?: string;
}): string {
  const lines = [
    `Hello ${input.name},`,
    `Your ${input.orgLabel} Smart ID Card details:`,
    '',
    `• Smart ID: ${input.smartId}`,
    ...(input.branch?.trim() ? [`• Branch: ${input.branch.trim()}`] : []),
    `• Shift: ${input.shift || '—'}`,
    `• Assigned Seat: ${input.seat || 'General Study'}`,
    ...(input.locker?.trim() ? [`• Locker: ${input.locker.trim()}`] : []),
    `• Plan: ${input.plan || '—'}`,
    ...(input.status?.trim() ? [`• Status: ${input.status.trim()}`] : []),
    ...(input.joined?.trim() ? [`• Admission Date: ${input.joined.trim()}`] : []),
    ...(input.expiryDate?.trim() ? [`• Valid Till: ${input.expiryDate.trim()}`] : []),
    ...(input.helpdeskPhone?.trim() ? [`• Helpdesk: ${input.helpdeskPhone.trim()}`] : []),
    '',
    input.footerNote || 'Please keep these card details handy while visiting the library.',
    `— ${input.orgLabel}`,
  ];
  return lines.join('\n');
}
