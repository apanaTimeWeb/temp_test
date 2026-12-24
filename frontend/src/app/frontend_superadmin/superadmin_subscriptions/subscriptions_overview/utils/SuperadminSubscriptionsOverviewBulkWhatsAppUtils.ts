// RESPONSIBILITY: Pure helpers for WhatsApp phone sanitization, overdue eligibility filtering, and wa.me URL building (strictly excludes Trial/Cancelled/Expired/Suspended).
// FLOW: useSuperadminSubscriptionsOverviewBulkWhatsApp -> SuperadminSubscriptionsOverviewBulkWhatsAppUtils -> wa.me URL string.

import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewFormatters';

const OVERDUE_REMINDER_STATUSES = new Set<string>(['Past Due', 'Grace Period', 'Overdue', 'PAST_DUE', 'GRACE_PERIOD', 'OVERDUE']);

export function isOverdueEligibleForReminder(sub: SuperadminSubscriptionRecord): boolean {
  return OVERDUE_REMINDER_STATUSES.has(String(sub.status ?? ''));
}

export function resolveSubscriptionCurrency(currency?: string | null): string {
  const clean = typeof currency === 'string' ? currency.trim().toUpperCase() : '';
  return /^[A-Z]{3}$/.test(clean) ? clean : 'INR';
}

export function sanitizeBulkWhatsAppPhone(rawPhone?: string | null): string | null {
  if (!rawPhone?.trim()) return null;
  let digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  return digits.length >= 10 ? digits : null;
}

export function buildBulkWhatsAppUrl(
  phone: string,
  template: string,
  sub: SuperadminSubscriptionRecord,
  locale: string,
  fallbacks: { partner: string; plan: string; status: string },
): string {
  const currency = resolveSubscriptionCurrency(sub.currency);
  const formattedMrr = formatSuperadminSubscriptionsMajorPreviewCurrency(sub.mrr, currency, locale);
  const personalized = template
    .replace(/\{tenant\}/gi, sub.tenant || fallbacks.partner)
    .replace(/\{plan\}/gi, sub.plan || fallbacks.plan)
    .replace(/\{status\}/gi, sub.status || fallbacks.status)
    .replace(/\{mrr\}/gi, formattedMrr);
  return `https://wa.me/${phone}?text=${encodeURIComponent(personalized)}`;
}
