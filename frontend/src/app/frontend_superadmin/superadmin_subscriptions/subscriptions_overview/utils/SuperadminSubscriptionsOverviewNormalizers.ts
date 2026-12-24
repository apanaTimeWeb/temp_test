// RESPONSIBILITY: Pure response normalizers for subscriptions_overview server reads (keeps Queries hook <= 150L).
// FLOW: useSuperadminSubscriptionsOverviewQueries -> SuperadminSubscriptionsOverviewNormalizers -> UI records.

import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';

export interface SubscriptionPlanCatalogItem {
  id?: string;
  name: string;
  price: number;
  branches: number;
}

export interface SubscriptionLibraryCatalogItem {
  id: string;
  name: string;
  code: string;
  city: string;
  contactEmail: string | null;
  status: string;
}

export function normalizeDisplayCycle(rawCycle: string): 'Monthly' | 'Half-Yearly' | 'Yearly' {
  const norm = rawCycle.trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (norm === 'YEARLY') return 'Yearly';
  if (norm === 'HALF_YEARLY') return 'Half-Yearly';
  return 'Monthly';
}

export function normalizeSubscriptionRecord(raw: unknown): SuperadminSubscriptionRecord {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rawCycle = String(r.displayCycle ?? r.billingCycle ?? r.cycle ?? '');
  const cleanStr = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  return {
    ...(r as unknown as SuperadminSubscriptionRecord),
    id: String(r.id ?? ''),
    tenant: String(r.tenant ?? r.libraryName ?? ''),
    plan: String(r.plan ?? r.planName ?? ''),
    email: cleanStr(r.email),
    phone: cleanStr(r.phone),
    billingContact: cleanStr(r.billingContact),
    currency: cleanStr(r.currency)?.toUpperCase() ?? 'INR',
    cycle: normalizeDisplayCycle(rawCycle),
    status: (r.displayStatus ?? r.status ?? '') as SuperadminSubscriptionRecord['status'],
    mrr: Number(r.mrr ?? 0),
    branchesCount: Number(r.branchesCount ?? 0),
  };
}
