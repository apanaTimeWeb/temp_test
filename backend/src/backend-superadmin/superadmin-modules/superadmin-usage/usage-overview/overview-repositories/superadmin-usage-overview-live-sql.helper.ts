// RESPONSIBILITY: Live read-only PostgreSQL SQL query and domain row mapper for usage-overview (Rule 75 <= 120L, Rule 92).
// FLOW: SuperadminUsageOverviewSearchRepository -> superadmin-usage-overview-live-sql.helper.ts -> LibraryUsageRecord

import type { LibraryUsageRecord, QuotaSeverity, ResourceMetric } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export interface LiveUsageSqlRow {
  readonly id: string; readonly name: string | null; readonly library_status: string | null;
  readonly plan_id: string | null; readonly plan_name: string | null;
  readonly branch_limit: number | string | null; readonly admin_limit: number | string | null;
  readonly staff_limit: number | string | null; readonly member_limit: number | string | null;
  readonly seat_limit: number | string | null; readonly locker_limit: number | string | null;
  readonly storage_limit_bytes: string | null; readonly sms_credits: number | string | null;
  readonly whatsapp_credits: number | string | null; readonly branches_used: number | string | null;
  readonly admins_used: number | string | null; readonly staff_used: number | string | null;
  readonly members_used: number | string | null; readonly seats_used: number | string | null;
  readonly lockers_used: number | string | null; readonly audit_events_30d: number | string | null;
}

export const LIVE_USAGE_SELECT_SQL = `
  SELECT l.id::text AS id, l.name, l.status AS library_status, p.id::text AS plan_id, p.name AS plan_name,
    p.branch_limit, p.admin_limit, p.staff_limit, p.member_limit, p.seat_limit, p.locker_limit,
    p.storage_limit_bytes::text AS storage_limit_bytes, p.sms_credits, p.whatsapp_credits,
    (SELECT COUNT(*)::int FROM public.branches b WHERE b.library_id = l.id AND b.deleted_at IS NULL) AS branches_used,
    (SELECT COUNT(DISTINCT rua.user_id)::int FROM public.role_user_assignments rua
      JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
      WHERE rua.library_id = l.id AND rua.deleted_at IS NULL AND LOWER(r.name) = 'admin') AS admins_used,
    (SELECT COUNT(*)::int FROM public.admin_staff st WHERE st.library_id = l.id AND st.deleted_at IS NULL) AS staff_used,
    (SELECT COUNT(*)::int FROM public.admin_members m WHERE m.library_id = l.id AND m.deleted_at IS NULL) AS members_used,
    (SELECT COUNT(*)::int FROM public.admin_seats se WHERE se.library_id = l.id AND se.deleted_at IS NULL) AS seats_used,
    (SELECT COUNT(*)::int FROM public.admin_lockers lk WHERE lk.library_id = l.id AND lk.deleted_at IS NULL) AS lockers_used,
    (SELECT COUNT(*)::int FROM public.audit_logs al
      WHERE al.library_id = l.id AND al.occurred_at >= NOW() - INTERVAL '30 days') AS audit_events_30d
  FROM public.libraries l
  LEFT JOIN LATERAL (
    SELECT s.plan_id, s.status, s.updated_at, s.id FROM public.superadmin_saas_subscriptions s
    WHERE s.library_id = l.id AND s.deleted_at IS NULL
    ORDER BY CASE WHEN UPPER(s.status) IN ('ACTIVE', 'TRIAL', 'PAST_DUE', 'GRACE_PERIOD') THEN 0 ELSE 1 END ASC,
      s.updated_at DESC, s.id DESC LIMIT 1
  ) sub ON TRUE
  LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL`;

const toNonNegInt = (raw: unknown): number => {
  const n = Number(raw ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
};

function resolveSeverity(current: number, limit: number): QuotaSeverity {
  if (limit <= 0) return 'NORMAL';
  const ratio = current / limit;
  if (ratio >= 1) return 'EXCEEDED_100';
  if (ratio >= 0.9) return 'CRITICAL_90';
  return ratio >= 0.8 ? 'WARNING_80' : 'NORMAL';
}

function metric(current: number, rawLimit: unknown, unit: string, enforced: boolean): ResourceMetric {
  const isUnlimited = rawLimit === null || rawLimit === undefined;
  const limit = isUnlimited ? 0 : toNonNegInt(rawLimit);
  const status = isUnlimited ? 'NORMAL' : resolveSeverity(current, limit);
  const details = isUnlimited ? 'Unlimited in plan' : enforced ? 'Live count • Hard-stop enforced' : 'Live count • Not enforced yet';
  return { current, limit, unit, status, details };
}

const unmetered = (rawLimit: unknown, unit: string): ResourceMetric => ({
  current: 0, limit: toNonNegInt(rawLimit), unit, status: 'NORMAL', details: 'Plan quota only — not metered yet',
});

export function mapLiveUsageRow(row: LiveUsageSqlRow): LibraryUsageRecord {
  const storageBytes = Number(row.storage_limit_bytes ?? 0);
  const storageLimitGb = Number.isFinite(storageBytes) && storageBytes > 0 ? Math.round((storageBytes / (1024 ** 3)) * 100) / 100 : 0;
  const auditEvents = toNonNegInt(row.audit_events_30d);
  const branchUsage = metric(toNonNegInt(row.branches_used), row.branch_limit, 'branches', true);
  const adminUsage = metric(toNonNegInt(row.admins_used), row.admin_limit, 'admins', false);
  const staffUsage = metric(toNonNegInt(row.staff_used), row.staff_limit, 'staff', true);
  const memberUsage = metric(toNonNegInt(row.members_used), row.member_limit, 'members', true);
  const seatUsage = metric(toNonNegInt(row.seats_used), row.seat_limit, 'seats', true);
  const lockerUsage = metric(toNonNegInt(row.lockers_used), row.locker_limit, 'lockers', true);
  const anyExceeded = [branchUsage, staffUsage, memberUsage, seatUsage, lockerUsage].some((m) => m.status === 'EXCEEDED_100');
  return {
    id: String(row.id), name: String(row.name || 'Unnamed Library'),
    planName: String(row.plan_name || 'Unassigned'), planId: String(row.plan_id || ''),
    branchUsage, adminUsage, staffUsage, memberUsage, seatUsage, lockerUsage,
    storageUsage: unmetered(storageLimitGb, 'GB'),
    smsUsage: unmetered(row.sms_credits, 'credits'),
    whatsappUsage: unmetered(row.whatsapp_credits, 'messages'),
    emailUsage: { ...unmetered(0, 'emails/mo'), sentCount: 0, monthlyLimit: 0, deliveryRatePercent: 0, bounceRatePercent: 0 } as LibraryUsageRecord['emailUsage'],
    apiUsage: { current: auditEvents, limit: 0, unit: 'events/30d', status: 'NORMAL', details: '30d audit log events (HTTP ingress not metered)', dailyCalls: 0, monthlyCalls: auditEvents, monthlyLimit: 0, rateLimitPerMinute: 0 } as LibraryUsageRecord['apiUsage'],
    exportUsage: { ...unmetered(0, 'exports/mo'), monthlyExportsCount: 0, monthlyExportsLimit: 0, dataExportedMb: 0 } as LibraryUsageRecord['exportUsage'],
    backupUsage: { ...unmetered(0, 'GB'), backupSizeGb: 0, backupSizeLimitGb: 0, snapshotCount: 0, lastBackupAt: '', backupStatus: 'HEALTHY' } as LibraryUsageRecord['backupUsage'],
    fileUploadUsage: { ...unmetered(0, 'files'), fileCount: 0, fileCountLimit: 0 },
    overagePolicy: anyExceeded ? 'UPGRADE_REQUIRED' : 'HARD_STOP',
    hasPendingRequest: false,
  };
}
