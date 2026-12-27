// RESPONSIBILITY: Display masking for parent phone numbers and safe WhatsApp click-to-chat URL builder.

/** Masks phone digits so full PII is not displayed in table/modal/toasts. */
export function maskAbsenteePhone(raw: string | null | undefined): string {
  if (!raw) return '—';
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 6) return '—';
  return `${'•'.repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
}

/** Returns true if phone string has valid E.164 digit length (10–15 digits after optional leading trunk 0). */
export function isValidWhatsAppPhone(rawPhone: string | null | undefined): boolean {
  let clean = (rawPhone ?? '').replace(/\D/g, '');
  if (clean.length === 11 && clean.startsWith('0')) clean = clean.slice(1);
  return clean.length >= 10 && clean.length <= 15;
}

/** Normalizes phone for WhatsApp click-to-chat URL; returns null if invalid (< 10 or > 15 E.164 digits). */
export function buildSafeWhatsAppUrl(
  rawPhone: string | null | undefined,
  message: string,
  defaultCountryCode?: string,
): string | null {
  let clean = (rawPhone ?? '').replace(/\D/g, '');
  if (clean.length === 11 && clean.startsWith('0')) clean = clean.slice(1);
  if (clean.length < 10 || clean.length > 15) return null;
  const countryDigits = (defaultCountryCode ?? '').replace(/\D/g, '');
  const target = clean.length === 10 && countryDigits ? `${countryDigits}${clean}` : clean;
  if (target.length > 15) return null;
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}
