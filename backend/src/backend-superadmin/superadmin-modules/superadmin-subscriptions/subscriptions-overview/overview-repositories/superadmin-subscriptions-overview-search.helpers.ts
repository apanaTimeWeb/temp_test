// RESPONSIBILITY: Pure SQL/mapping/error helpers for subscriptions-overview search repository.
// FLOW: SearchRepository | CatalogRepository -> superadmin-subscriptions-overview-search.helpers.ts

import { isIP } from 'node:net';

import {
  SuperadminSubscriptionsOverviewConflictException,
  SuperadminSubscriptionsOverviewForbiddenException,
  SuperadminSubscriptionsOverviewInternalException,
  SuperadminSubscriptionsOverviewNotFoundException,
  SuperadminSubscriptionsOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import type {
  SuperadminSubscriptionHistoryEntry,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const SUBSCRIPTION_SELECT_COLUMNS =
  'id, library_id, plan_id, library_name, plan_name, status, display_status, billing_cycle, display_cycle, mrr, recurring_amount_minor, currency, starts_at, expires_at, renewal_date, grace_period_days, auto_renewal, discount_percent, branches_count, revision, updated_at';
export const HISTORY_SELECT_COLUMNS =
  'id, subscription_id, occurred_at, actor_id, operation, previous_status, next_status, reason, revision';

export interface SubscriptionOverviewRow {
  readonly id: string;
  readonly library_id: string;
  readonly plan_id: string;
  readonly library_name: string;
  readonly plan_name: string;
  readonly status: SuperadminSubscriptionViewRecord['status'];
  readonly display_status: SuperadminSubscriptionViewRecord['displayStatus'];
  readonly billing_cycle: SuperadminSubscriptionViewRecord['billingCycle'];
  readonly display_cycle: SuperadminSubscriptionViewRecord['displayCycle'];
  readonly mrr: string | number;
  readonly recurring_amount_minor: string | null;
  readonly currency: string | null;
  readonly starts_at: Date | string | null;
  readonly expires_at: Date | string | null;
  readonly renewal_date: string | null;
  readonly grace_period_days: number | null;
  readonly auto_renewal: boolean;
  readonly discount_percent: string | number | null;
  readonly branches_count: number;
  readonly revision: number;
  readonly updated_at: Date | string;
}

export interface SubscriptionHistoryRow {
  readonly id: string;
  readonly subscription_id: string;
  readonly occurred_at: Date | string;
  readonly actor_id: string;
  readonly operation: string;
  readonly previous_status: string | null;
  readonly next_status: string;
  readonly reason: string | null;
  readonly revision: number;
}

const toIso = (v: Date | string | null | undefined): string | undefined =>
  v == null ? undefined : v instanceof Date ? v.toISOString() : String(v);

export function mapSubscriptionRow(row: SubscriptionOverviewRow): SuperadminSubscriptionViewRecord {
  const nowIso = new Date().toISOString();
  return {
    id: row.id,
    libraryId: row.library_id,
    planId: row.plan_id,
    libraryName: row.library_name,
    planName: row.plan_name,
    status: row.status,
    displayStatus: row.display_status,
    billingCycle: row.billing_cycle,
    displayCycle: row.display_cycle,
    mrr: Number(row.mrr ?? 0),
    recurringAmountMinor: row.recurring_amount_minor ?? null,
    currency: row.currency ?? null,
    startsAt: toIso(row.starts_at) ?? nowIso,
    expiresAt: toIso(row.expires_at) ?? null,
    renewalDate: row.renewal_date ?? null,
    gracePeriodDays: row.grace_period_days != null ? Number(row.grace_period_days) : null,
    autoRenewal: Boolean(row.auto_renewal),
    discountPercent: row.discount_percent != null ? Number(row.discount_percent) : null,
    branchesCount: Number(row.branches_count ?? 1),
    revision: Number(row.revision ?? 0),
    updatedAt: toIso(row.updated_at) ?? nowIso,
  };
}

export function mapHistoryRow(row: SubscriptionHistoryRow): SuperadminSubscriptionHistoryEntry {
  return {
    id: row.id,
    subscriptionId: row.subscription_id,
    occurredAt: toIso(row.occurred_at) ?? new Date().toISOString(),
    actorId: row.actor_id,
    operation: row.operation,
    previousStatus: row.previous_status as SuperadminSubscriptionHistoryEntry['previousStatus'],
    nextStatus: row.next_status as SuperadminSubscriptionHistoryEntry['nextStatus'],
    reason: row.reason ?? null,
    revision: Number(row.revision ?? 0),
  };
}

export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function buildOverviewFilterClause(filters: {
  search?: string;
  status?: string;
  cycle?: string;
  plan?: string;
}): { whereSql: string; params: unknown[] } {
  const cond: string[] = ['deleted_at IS NULL'];
  const params: unknown[] = [];
  const search = filters.search?.trim() ?? '';
  const status = filters.status?.trim().toLowerCase() ?? '';
  const cycle = filters.cycle?.trim().toLowerCase() ?? '';
  const plan = filters.plan?.trim().toLowerCase() ?? '';

  if (search) {
    params.push(`%${escapeLikePattern(search)}%`);
    cond.push(`CONCAT_WS(' ', id, library_name, plan_name) ILIKE $${params.length} ESCAPE '\\'`);
  }
  if (status && status !== 'all') {
    params.push(status);
    cond.push(`(LOWER(status) = $${params.length} OR LOWER(display_status) = $${params.length})`);
  }
  if (cycle && cycle !== 'all') {
    params.push(cycle);
    cond.push(`(LOWER(billing_cycle) = $${params.length} OR LOWER(display_cycle) = $${params.length})`);
  }
  if (plan && plan !== 'all') {
    params.push(plan);
    cond.push(`(LOWER(plan_name) = $${params.length} OR LOWER(plan_id) = $${params.length})`);
  }
  return { whereSql: cond.join(' AND '), params };
}

export function normalizeAuditMeta(meta: { roleId?: string; requestId?: string; ipAddress?: string | null }) {
  const requestId = meta.requestId && UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ip = meta.ipAddress?.trim() || '';
  const ipAddress = ip.length > 0 && isIP(ip) !== 0 && !ip.includes('%') ? ip : null;
  return { requestId, actorRole, ipAddress };
}

export function buildRecordParams(r: SuperadminSubscriptionViewRecord): unknown[] {
  return [
    r.id, r.libraryId ?? '', r.planId ?? '', r.libraryName ?? '', r.planName ?? '',
    r.status ?? 'TRIAL', r.displayStatus ?? 'Trial', r.billingCycle ?? 'MONTHLY', r.displayCycle ?? 'Monthly',
    Number(r.mrr ?? 0), r.recurringAmountMinor ?? null, r.currency ?? null,
    r.startsAt ?? null, r.expiresAt ?? null, r.renewalDate ?? null, r.gracePeriodDays ?? null,
    Boolean(r.autoRenewal), r.discountPercent ?? null, Number(r.branchesCount ?? 1), Number(r.revision ?? 0),
  ];
}

export function mapOverviewPgError(err: unknown, fallbackCode: string): never {
  if (
    err instanceof SuperadminSubscriptionsOverviewInternalException ||
    err instanceof SuperadminSubscriptionsOverviewValidationException ||
    err instanceof SuperadminSubscriptionsOverviewConflictException ||
    err instanceof SuperadminSubscriptionsOverviewNotFoundException ||
    err instanceof SuperadminSubscriptionsOverviewForbiddenException
  ) {
    throw err;
  }
  const obj = err && typeof err === 'object' ? (err as { code?: unknown; driverError?: { code?: unknown } }) : null;
  const code = obj?.code ?? obj?.driverError?.code;
  if (code === '22P02') throw new SuperadminSubscriptionsOverviewValidationException('SUBSCRIPTIONS.OVERVIEW.INVALID_IDENTIFIER');
  if (code === '23505') throw new SuperadminSubscriptionsOverviewConflictException('SUBSCRIPTIONS.OVERVIEW.CONFLICT');
  if (code === '23503') throw new SuperadminSubscriptionsOverviewValidationException('SUBSCRIPTIONS.OVERVIEW.REFERENCE_INVALID');
  throw new SuperadminSubscriptionsOverviewInternalException(fallbackCode);
}

export async function resolveAuditableActorId(
  tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
  actorId: string,
): Promise<string | null> {
  if (!UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(
    `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [actorId],
  )) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}

export function formatSafeValidationCode(prefix: string, issues: ReadonlyArray<{ path: PropertyKey[] }>): string {
  const fields = Array.from(
    new Set(issues.map((i) => i.path.map(String).join('.')).filter((n) => /^[a-zA-Z0-9_.]+$/.test(n))),
  );
  return fields.length > 0 ? `${prefix}:${fields.join(',')}` : prefix;
}
