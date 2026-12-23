// RESPONSIBILITY: Pure SQL/mapping/error helpers for subscriptions-active-subscribers read repository.
// FLOW: SuperadminSubscriptionsActiveSubscribersReadRepository -> superadmin-subscriptions-active-subscribers-read.helpers.ts

import { isIP } from 'node:net';

import {
  SUPERADMIN_ACTIVE_SUBSCRIBERS_DUE_SOON_DB_STATUSES,
  SUPERADMIN_ACTIVE_SUBSCRIBERS_OVERDUE_DB_STATUSES,
  SUPERADMIN_ACTIVE_SUBSCRIBERS_YEARLY_DB_CYCLES,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';
import {
  SuperadminActiveSubscribersConflictException,
  SuperadminActiveSubscribersInternalException,
  SuperadminActiveSubscribersValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-exceptions/superadmin-subscriptions-active-subscribers-exceptions.js';
import type {
  ActiveSubscriberCycle,
  ActiveSubscriberPaymentStatus,
  ActiveSubscribersAuditMeta,
  SuperadminActiveSubscriberRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const SUBSCRIBER_FROM_SQL = `
  public.superadmin_saas_subscriptions s
  LEFT JOIN public.libraries l ON l.id = s.library_id AND l.deleted_at IS NULL
  LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
`.trim();
export const SUBSCRIBER_SELECT_COLUMNS = `
  s.id::text AS id,
  l.name AS library_name,
  p.name AS plan_name,
  s.status,
  s.billing_cycle,
  ROUND(
    CASE
      WHEN UPPER(s.status) IN ('CANCELLED', 'EXPIRED') THEN 0
      WHEN s.billing_cycle = 'YEARLY' THEN COALESCE(s.recurring_amount_minor, 0)::numeric / 1200
      WHEN s.billing_cycle = 'HALF_YEARLY' THEN COALESCE(s.recurring_amount_minor, 0)::numeric / 600
      ELSE COALESCE(s.recurring_amount_minor, 0)::numeric / 100
    END,
    2
  ) AS mrr,
  s.renewal_date::text AS renewal_date,
  l.contact_email AS email,
  l.contact_phone AS phone,
  COALESCE(NULLIF(BTRIM(l.owner_name), ''), NULLIF(BTRIM(l.contact_email), '')) AS billing_contact
`.trim();
export const NON_PAID_DB_STATUSES: readonly string[] = [
  ...SUPERADMIN_ACTIVE_SUBSCRIBERS_DUE_SOON_DB_STATUSES,
  ...SUPERADMIN_ACTIVE_SUBSCRIBERS_OVERDUE_DB_STATUSES,
];

export interface SubscriptionOverviewSubscriberRow {
  readonly id?: string;
  readonly library_name?: string | null;
  readonly plan_name?: string | null;
  readonly status?: string | null;
  readonly billing_cycle?: string | null;
  readonly mrr?: string | number | null;
  readonly renewal_date?: string | null;
  readonly email?: string | null;
  readonly phone?: string | null;
  readonly billing_contact?: string | null;
}

const STATUS_MAP: Record<string, ActiveSubscriberPaymentStatus> = {
  ACTIVE: 'Paid',
  PAID: 'Paid',
  TRIAL: 'Due Soon',
  'DUE SOON': 'Due Soon',
  GRACE_PERIOD: 'Due Soon',
  'GRACE PERIOD': 'Due Soon',
  PAST_DUE: 'Overdue',
  'PAST DUE': 'Overdue',
  OVERDUE: 'Overdue',
  SUSPENDED: 'Overdue',
  CANCELLED: 'Overdue',
  EXPIRED: 'Overdue',
};

export function normalizeAuditMeta(meta?: ActiveSubscribersAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = meta?.requestId && UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta?.roleId?.trim() || 'SUPERADMIN';
  const ip = meta?.ipAddress?.trim() || '';
  const ipAddress = ip.length > 0 && isIP(ip) !== 0 && !ip.includes('%') ? ip : null;
  return { requestId, actorRole, ipAddress };
}

export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function mapRowToSubscriber(row: SubscriptionOverviewSubscriberRow): SuperadminActiveSubscriberRecord {
  const rawStatus = String(row.status ?? 'Active').toUpperCase();
  const cycleRaw = String(row.billing_cycle ?? 'Monthly').toUpperCase();
  const cycle: ActiveSubscriberCycle = (SUPERADMIN_ACTIVE_SUBSCRIBERS_YEARLY_DB_CYCLES as readonly string[]).includes(cycleRaw)
    ? 'Yearly'
    : 'Monthly';
  const clean = (v?: string | null) => (typeof v === 'string' && v.trim() ? v : undefined);
  return {
    id: String(row.id ?? ''),
    tenant: clean(row.library_name) ?? 'Library Account',
    email: clean(row.email),
    phone: clean(row.phone),
    billingContact: clean(row.billing_contact),
    renewalDate: clean(row.renewal_date),
    plan: clean(row.plan_name) ?? 'Starter',
    cycle,
    status: STATUS_MAP[rawStatus] ?? 'Paid',
    mrr: Number(row.mrr ?? 0),
  };
}

export function buildSubscriberFilterClause(filters: {
  search?: string;
  status?: string;
  plan?: string;
  cycle?: string;
}): { whereSql: string; params: unknown[] } {
  const conditions: string[] = ['s.deleted_at IS NULL'];
  const params: unknown[] = [];
  const search = filters.search?.trim() ?? '';
  const status = filters.status?.trim() ?? '';
  const plan = filters.plan?.trim() ?? '';
  const cycle = filters.cycle?.trim() ?? '';

  if (search) {
    params.push(`%${escapeLikePattern(search)}%`);
    conditions.push(
      `CONCAT_WS(' ', s.id::text, COALESCE(l.name, ''), COALESCE(p.name, ''), COALESCE(l.contact_email, ''), COALESCE(l.owner_name, ''), COALESCE(l.contact_phone, '')) ILIKE $${params.length} ESCAPE '\\'`,
    );
  }
  if (status === 'Due Soon') {
    params.push(SUPERADMIN_ACTIVE_SUBSCRIBERS_DUE_SOON_DB_STATUSES);
    conditions.push(`UPPER(COALESCE(s.status, 'ACTIVE')) = ANY($${params.length}::text[])`);
  } else if (status === 'Overdue') {
    params.push(SUPERADMIN_ACTIVE_SUBSCRIBERS_OVERDUE_DB_STATUSES);
    conditions.push(`UPPER(COALESCE(s.status, 'ACTIVE')) = ANY($${params.length}::text[])`);
  } else if (status === 'Paid') {
    params.push(NON_PAID_DB_STATUSES);
    conditions.push(`NOT (UPPER(COALESCE(s.status, 'ACTIVE')) = ANY($${params.length}::text[]))`);
  }
  if (plan && plan.toLowerCase() !== 'all') {
    params.push(plan.toLowerCase());
    conditions.push(`LOWER(COALESCE(NULLIF(BTRIM(p.name), ''), 'Starter')) = $${params.length}`);
  }
  if (cycle === 'Yearly') {
    params.push(SUPERADMIN_ACTIVE_SUBSCRIBERS_YEARLY_DB_CYCLES);
    conditions.push(`UPPER(COALESCE(s.billing_cycle, 'Monthly')) = ANY($${params.length}::text[])`);
  } else if (cycle === 'Monthly') {
    params.push(SUPERADMIN_ACTIVE_SUBSCRIBERS_YEARLY_DB_CYCLES);
    conditions.push(`NOT (UPPER(COALESCE(s.billing_cycle, 'Monthly')) = ANY($${params.length}::text[]))`);
  }

  return { whereSql: conditions.join(' AND '), params };
}

export function mapActiveSubscribersPgError(err: unknown, fallbackCode: string): never {
  if (
    err instanceof SuperadminActiveSubscribersInternalException ||
    err instanceof SuperadminActiveSubscribersValidationException ||
    err instanceof SuperadminActiveSubscribersConflictException
  ) {
    throw err;
  }
  const obj = err && typeof err === 'object' ? (err as { code?: unknown; driverError?: { code?: unknown } }) : null;
  const pgCode = obj?.code ?? obj?.driverError?.code;
  if (pgCode === '22P02') {
    throw new SuperadminActiveSubscribersValidationException('SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.INVALID_IDENTIFIER');
  }
  if (pgCode === '23505') {
    throw new SuperadminActiveSubscribersConflictException('SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.CONFLICT');
  }
  if (pgCode === '23503') {
    throw new SuperadminActiveSubscribersValidationException('SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.REFERENCE_INVALID');
  }
  throw new SuperadminActiveSubscribersInternalException(fallbackCode);
}

export async function resolveAuditableActorId(
  tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
  actorId?: string,
): Promise<string | null> {
  if (!actorId || !UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(
    `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [actorId],
  )) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}
