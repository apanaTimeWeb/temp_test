// RESPONSIBILITY: Safe decimal-string rupee-to-minor-unit parser and neutral WhatsApp phone normalizer for members_new_admission.

export function parseAdmissionRupeesToMinor(raw: string | number | null | undefined): number {
  if (raw === null || raw === undefined) return 0;
  const cleaned = String(raw).replaceAll(',', '').replace(/[^\d.eE+-]/g, '').trim();
  const match = /^(-)?(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(cleaned);
  if (!match) return 0;
  let intPart = match[2];
  let fracPart = match[3] ?? '';
  const exp = match[4] ? Number.parseInt(match[4], 10) : 0;
  if (!Number.isFinite(exp) || Math.abs(exp) > 12) return 0;
  if (exp > 0) {
    const shift = Math.min(exp, fracPart.length);
    intPart += fracPart.slice(0, shift);
    fracPart = fracPart.slice(shift) + '0'.repeat(exp - shift);
  } else if (exp < 0) {
    const shift = -exp;
    if (shift >= intPart.length) {
      fracPart = `${'0'.repeat(shift - intPart.length)}${intPart}${fracPart}`;
      intPart = '0';
    } else {
      fracPart = `${intPart.slice(-shift)}${fracPart}`;
      intPart = intPart.slice(0, -shift);
    }
  }
  const padded = `${fracPart}000`;
  const minor = Number(intPart) * 100 + Number(padded.slice(0, 2)) + (Number(padded[2]) >= 5 ? 1 : 0);
  if (!Number.isSafeInteger(minor)) return 0;
  return match[1] ? -minor : minor;
}

export function normalizeAdmissionWhatsAppPhone(phone: string | null | undefined, defaultCountryCode?: string): string {
  let digits = (phone ?? '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length < 7 || digits.length > 15) return '';
  const cc = (defaultCountryCode ?? '').replace(/\D/g, '');
  return digits.length === 10 && cc ? `${cc}${digits}` : digits;
}
