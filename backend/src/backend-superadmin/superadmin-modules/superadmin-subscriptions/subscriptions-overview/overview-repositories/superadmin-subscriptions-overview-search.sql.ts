// RESPONSIBILITY: Canonical SQL fragments and FK/money persistence helpers for public.superadmin_saas_subscriptions (Rule 39A).
// FLOW: SearchRepository -> superadmin-subscriptions-overview-search.sql.ts -> PostgreSQL

import { getCycleMonths, majorToMinorBigInt } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-domain/superadmin-subscriptions-overview-read-model.domain.js';
import {
  SuperadminSubscriptionsOverviewConflictException,
  SuperadminSubscriptionsOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import type {
  SubscriptionBillingCycle,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

export const CANONICAL_SUBSCRIPTION_FROM_SQL = `
  public.superadmin_saas_subscriptions s
  INNER JOIN public.libraries l ON l.id = s.library_id AND l.deleted_at IS NULL
  LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
`.trim();

export const CANONICAL_SUBSCRIPTION_SELECT_COLUMNS = `
  s.id::text AS id, s.library_id::text AS library_id, s.plan_id::text AS plan_id,
  COALESCE(NULLIF(BTRIM(l.name), ''), 'Library Account') AS library_name,
  COALESCE(NULLIF(BTRIM(p.name), ''), 'Unknown Plan') AS plan_name,
  NULLIF(BTRIM(l.contact_email), '') AS email,
  NULLIF(BTRIM(l.contact_phone), '') AS phone,
  COALESCE(NULLIF(BTRIM(l.owner_name), ''), NULLIF(BTRIM(l.contact_email), '')) AS billing_contact,
  s.status,
  CASE UPPER(s.status)
    WHEN 'TRIAL' THEN 'Trial' WHEN 'PAST_DUE' THEN 'Past Due' WHEN 'GRACE_PERIOD' THEN 'Grace Period'
    WHEN 'SUSPENDED' THEN 'Suspended' WHEN 'CANCELLED' THEN 'Cancelled' WHEN 'EXPIRED' THEN 'Expired'
    ELSE 'Active'
  END AS display_status,
  s.billing_cycle,
  CASE UPPER(s.billing_cycle) WHEN 'YEARLY' THEN 'Yearly' WHEN 'HALF_YEARLY' THEN 'Half-Yearly' WHEN 'QUARTERLY' THEN 'Quarterly' ELSE 'Monthly' END AS display_cycle,
  ROUND(CASE
    WHEN UPPER(s.status) NOT IN ('ACTIVE', 'TRIAL')
      OR (s.starts_at IS NOT NULL AND s.starts_at > NOW())
      OR (s.expires_at IS NOT NULL AND s.expires_at <= NOW())
      OR UPPER(COALESCE(NULLIF(BTRIM(s.currency), ''), 'INR')) <> 'INR' THEN 0
    WHEN UPPER(s.billing_cycle) = 'YEARLY' THEN ROUND(COALESCE(s.recurring_amount_minor, 0)::numeric / 12) / 100
    WHEN UPPER(s.billing_cycle) = 'HALF_YEARLY' THEN ROUND(COALESCE(s.recurring_amount_minor, 0)::numeric / 6) / 100
    WHEN UPPER(s.billing_cycle) = 'QUARTERLY' THEN ROUND(COALESCE(s.recurring_amount_minor, 0)::numeric / 3) / 100
    ELSE COALESCE(s.recurring_amount_minor, 0)::numeric / 100
  END, 2) AS mrr,
  s.recurring_amount_minor::text AS recurring_amount_minor, NULLIF(BTRIM(s.currency), '') AS currency,
  s.starts_at, s.expires_at, s.renewal_date::text AS renewal_date, s.grace_period_days,
  COALESCE(s.auto_renewal, false) AS auto_renewal, s.discount_percent,
  (SELECT COUNT(*)::int FROM public.branches b WHERE b.library_id = s.library_id AND b.deleted_at IS NULL) AS branches_count,
  s.revision, s.updated_at
`.trim();

const INSERT_SQL = `INSERT INTO public.superadmin_saas_subscriptions (
  id, library_id, plan_id, billing_cycle, status, starts_at, expires_at, renewal_date,
  recurring_amount_minor, currency, grace_period_days, auto_renewal, discount_percent,
  revision, cancelled_at, updated_at, deleted_at
) VALUES (
  $1::uuid, $2::uuid, $3::uuid, $4, $5, $6::timestamptz, $7::timestamptz, $8::date,
  $9::bigint, $10, $11::int, $12::boolean, $13::numeric,
  $14::int, CASE WHEN $5 IN ('CANCELLED', 'EXPIRED') THEN NOW() ELSE NULL END, NOW(), NULL
) ON CONFLICT (id) DO NOTHING RETURNING id::text AS id`;

const UPDATE_SQL = `UPDATE public.superadmin_saas_subscriptions SET
  plan_id = $2::uuid, billing_cycle = $3, status = $4,
  starts_at = COALESCE($5::timestamptz, starts_at),
  expires_at = CASE WHEN $6::timestamptz IS NULL THEN expires_at ELSE $6::timestamptz END,
  renewal_date = CASE WHEN $7::date IS NULL THEN renewal_date ELSE $7::date END,
  recurring_amount_minor = $8::bigint, currency = $9, grace_period_days = $10::int,
  auto_renewal = $11::boolean, discount_percent = $12::numeric, revision = $13::int,
  cancelled_at = CASE WHEN $4 IN ('CANCELLED', 'EXPIRED') THEN COALESCE(cancelled_at, NOW()) ELSE NULL END,
  updated_at = NOW()
WHERE id = $1::uuid AND deleted_at IS NULL AND revision = $14::int
RETURNING id::text AS id`;

type QueryTx = { query(sql: string, params?: unknown[]): Promise<unknown> };

const unwrapRows = <T>(raw: unknown): T[] =>
  (Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : Array.isArray(raw) ? raw : []) as T[];

export function resolveMoneyForCanonical(record: SuperadminSubscriptionViewRecord): {
  recurringAmountMinor: string | null;
  currency: string | null;
} {
  if (record.status === 'DRAFT' || record.status === 'TRIAL') {
    return { recurringAmountMinor: null, currency: null };
  }
  const mrrMinor = majorToMinorBigInt(Number.isFinite(record.mrr) ? record.mrr : 0);
  const mult = BigInt(getCycleMonths(record.billingCycle));
  const cleanCurrency = (record.currency ?? 'INR').trim().toUpperCase();
  return {
    recurringAmountMinor: (mrrMinor * mult).toString(),
    currency: /^[A-Z]{3}$/.test(cleanCurrency) ? cleanCurrency : 'INR',
  };
}

export function normalizeFilterCycle(raw: string): SubscriptionBillingCycle | string {
  return raw.trim().toUpperCase().replace(/[\s-]+/g, '_');
}

async function resolveCanonicalPlanId(tx: QueryTx, planId: string, planName: string, uuidRe: RegExp, preferName: boolean): Promise<string> {
  const byName = async (): Promise<string | null> => {
    if (!planName.trim()) return null;
    const rows = (await tx.query(
      `SELECT id::text AS id FROM public.superadmin_saas_plans WHERE deleted_at IS NULL AND LOWER(BTRIM(name)) = LOWER(BTRIM($1)) ORDER BY active DESC, updated_at DESC, id DESC LIMIT 1`,
      [planName.trim()],
    )) as Array<{ id?: string }>;
    return rows[0]?.id ? String(rows[0].id) : null;
  };
  const byId = async (): Promise<string | null> => {
    if (!uuidRe.test(planId)) return null;
    const rows = (await tx.query(`SELECT id::text AS id FROM public.superadmin_saas_plans WHERE deleted_at IS NULL AND id = $1::uuid LIMIT 1`, [planId])) as Array<{ id?: string }>;
    return rows[0]?.id ? String(rows[0].id) : null;
  };
  const resolved = preferName ? (await byName()) ?? (await byId()) : (await byId()) ?? (await byName());
  if (!resolved) throw new SuperadminSubscriptionsOverviewValidationException('SUBSCRIPTIONS.OVERVIEW.PLAN_NOT_FOUND');
  return resolved;
}

export async function persistCanonicalSubscription(
  tx: QueryTx,
  record: SuperadminSubscriptionViewRecord,
  uuidRe: RegExp,
  expectedRevision?: number,
): Promise<void> {
  if (!uuidRe.test(record.id)) throw new SuperadminSubscriptionsOverviewValidationException('SUBSCRIPTIONS.OVERVIEW.INVALID_IDENTIFIER');
  const isCreate = record.revision === 0 && expectedRevision === undefined;
  const planId = await resolveCanonicalPlanId(tx, record.planId, record.planName, uuidRe, !isCreate);
  const { recurringAmountMinor, currency } = resolveMoneyForCanonical(record);
  const billingCycle = record.billingCycle ?? 'MONTHLY';
  const status = record.status ?? 'TRIAL';

  if (isCreate) {
    if (!uuidRe.test(record.libraryId)) throw new SuperadminSubscriptionsOverviewValidationException('SUBSCRIPTIONS.OVERVIEW.LIBRARY_ID_REQUIRED');
    const libRows = (await tx.query(`SELECT id::text AS id FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [record.libraryId])) as Array<{ id?: string }>;
    if (libRows.length === 0) throw new SuperadminSubscriptionsOverviewValidationException('SUBSCRIPTIONS.OVERVIEW.LIBRARY_NOT_FOUND');
    const rows = unwrapRows<{ id?: string }>(await tx.query(INSERT_SQL, [
      record.id, record.libraryId, planId, billingCycle, status, record.startsAt ?? new Date().toISOString(),
      record.expiresAt ?? null, record.renewalDate ?? null, recurringAmountMinor, currency,
      record.gracePeriodDays ?? null, Boolean(record.autoRenewal), record.discountPercent ?? null, Number(record.revision ?? 0),
    ]));
    if (rows.length === 0) throw new SuperadminSubscriptionsOverviewConflictException('SUBSCRIPTIONS.OVERVIEW.RECORD_EXISTS');
    return;
  }

  const rows = unwrapRows<{ id?: string }>(await tx.query(UPDATE_SQL, [
    record.id, planId, billingCycle, status, record.startsAt ?? null, record.expiresAt ?? null, record.renewalDate ?? null,
    recurringAmountMinor, currency, record.gracePeriodDays ?? null, Boolean(record.autoRenewal),
    record.discountPercent ?? null, Number(record.revision ?? 0), expectedRevision ?? Math.max(0, record.revision - 1),
  ]));
  if (rows.length === 0) throw new SuperadminSubscriptionsOverviewConflictException('SUBSCRIPTIONS.OVERVIEW.REVISION_OR_DELETED_CONFLICT');
}
