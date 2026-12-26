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
