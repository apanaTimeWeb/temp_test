import { getCurrentUser } from '@/lib/auth';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';

export interface RenewalMessageItem {
  id: number | string;
  studentName: string;
  smartId: string;
  shift: string;
  plan: string;
  expiryDate: string;
  daysLeft: number;
  due: number;
  phone?: string;
}

export interface RenewalWhatsAppResult {
  ok: boolean;
  maskedPhone?: string;
  reason?: 'missing_phone' | 'invalid_phone' | 'popup_blocked';
}

export function formatRenewalInr(majorAmount: number): string {
  const hasFraction = Math.abs(majorAmount % 1) > Number.EPSILON;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(majorAmount);
}

/** Formats minor-unit renewal dues into exact major-unit INR display text without rounding away paise. */
export function formatRenewalMinorInr(minorAmount: number): string {
  if (!Number.isFinite(minorAmount)) return '—';
  return formatRenewalInr(minorAmount / 100);
}

export function normalizeRenewalWhatsAppPhone(
  rawPhone?: string,
  defaultCountryCode?: string,
): { digits: string; masked: string } | { reason: 'missing_phone' | 'invalid_phone' } {
  const trimmed = (rawPhone ?? '').trim();
  if (!trimmed) return { reason: 'missing_phone' };
  let digits = trimmed.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length < 10 || digits.length > 15) return { reason: 'invalid_phone' };
  const cc = (defaultCountryCode ?? '').replace(/\D/g, '');
  const target = digits.length === 10 && cc ? `${cc}${digits}` : digits;
  const masked = digits.length >= 4 ? `${digits.slice(0, 2)}••••${digits.slice(-2)}` : '••••';
  return { digits: target, masked };
}

export function openRenewalWhatsAppReminder(
  rawPhone: string | undefined,
  message: string,
  defaultCountryCode?: string,
): RenewalWhatsAppResult {
  const normalized = normalizeRenewalWhatsAppPhone(rawPhone, defaultCountryCode);
  if ('reason' in normalized) return { ok: false, reason: normalized.reason };
  const popup = window.open(`https://wa.me/${normalized.digits}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  if (!popup) return { ok: false, maskedPhone: normalized.masked, reason: 'popup_blocked' };
  popup.opener = null;
  recordManualWhatsappDispatch({
    recipientPhone: normalized.digits,
    messageContent: message,
    messageType: 'renewal',
  });
  return { ok: true, maskedPhone: normalized.masked };
}

export function getRenewalTemplates() {
  const sampleDue = '{due}';
  const user = getCurrentUser('manager');
  const lib = user?.libraryName?.trim();
  const branch = user?.branchName?.trim();
  const org = lib && branch && lib.toLowerCase() !== branch.toLowerCase()
    ? `${lib} (${branch})`
    : lib || branch || 'Library';
  return [
    {
      label: 'Upcoming (Friendly)',
      text: `Hello {name}, your ${org} subscription ({smartId} • {plan}) is expiring on {expiry} ({daysLeft} days left). Please renew timely to retain your seat. — ${org}`,
    },
    {
      label: 'Critical Alert (1-3 Days)',
      text: `Urgent: Hello {name}, your ${org} access ({smartId}) will expire in {daysLeft} days. Renewal fee due: ${sampleDue}. Please renew today at the desk or online. — ${org}`,
    },
    {
      label: 'Expired Notice',
      text: `Attention: Hello {name}, your ${org} membership ({smartId}) expired on {expiry}. Pending renewal amount: ${sampleDue}. Kindly clear dues to avoid seat suspension. — ${org}`,
    },
  ];
}

export function personalizeRenewalTemplate(template: string, item: RenewalMessageItem): string {
  return template
    .replace(/{name}/gi, item.studentName)
    .replace(/{smartId}/gi, item.smartId)
    .replace(/{plan}/gi, item.plan)
    .replace(/{shift}/gi, item.shift)
    .replace(/{expiry}/gi, item.expiryDate)
    .replace(/{daysLeft}/gi, String(Math.abs(item.daysLeft)))
    .replace(/{due}/gi, formatRenewalMinorInr(item.due));
}
