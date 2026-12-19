// RESPONSIBILITY: Display masking for parent phone numbers and safe WhatsApp click-to-chat URL builder.

/** Masks phone digits so full PII is not displayed in table/modal/toasts. */
export function maskAbsenteePhone(raw: string | null | undefined): string {
  if (!raw) return '—';
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 6) return '—';
  return `${'•'.repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
}

/** Normalizes phone for WhatsApp click-to-chat URL; returns null if invalid (< 10 digits). */
export function buildSafeWhatsAppUrl(rawPhone: string | null | undefined, message: string): string | null {
  let clean = (rawPhone ?? '').replace(/\D/g, '');
  if (clean.length === 11 && clean.startsWith('0')) clean = clean.slice(1);
  if (clean.length < 10) return null;
  const target = clean.length === 10 ? `91${clean}` : clean;
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}
