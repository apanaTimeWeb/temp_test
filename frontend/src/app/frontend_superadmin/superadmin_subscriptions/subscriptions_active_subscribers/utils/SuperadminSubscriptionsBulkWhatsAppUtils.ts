// RESPONSIBILITY: Pure helpers for WhatsApp phone sanitization and message template interpolation.
// FLOW: useSuperadminSubscriptionsBulkWhatsApp -> SuperadminSubscriptionsBulkWhatsAppUtils -> wa.me URL string.

import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/types/SuperadminSubscriptionsActiveSubscribersTypes';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersFormatters';

export function sanitizeBulkWhatsAppPhone(rawPhone?: string): string | null {
  if (!rawPhone?.trim()) return null;
  let digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  return digits || null;
}

export function buildBulkWhatsAppUrl(
  phone: string,
  template: string,
  sub: SuperadminSubscriptionRecord,
  locale: string,
  fallbacks: { partner: string; plan: string; status: string },
): string {
  const formattedMrr = formatSuperadminSubscriptionsMajorPreviewCurrency(sub.mrr, 'INR', locale);
  const personalized = template
    .replace(/\{tenant\}/gi, sub.tenant || fallbacks.partner)
    .replace(/\{plan\}/gi, sub.plan || fallbacks.plan)
    .replace(/\{status\}/gi, sub.status || fallbacks.status)
    .replace(/\{mrr\}/gi, formattedMrr);
  return `https://wa.me/${phone}?text=${encodeURIComponent(personalized)}`;
}
