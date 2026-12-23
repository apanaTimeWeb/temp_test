// RESPONSIBILITY: Pure section mappers for truthful infrastructure health and upgrade/quota queues (Rule 75 <= 120L).
// FLOW: SuperadminDashboardOverviewService -> superadmin-dashboard-overview-sections.mapper.ts

import { toIsoDateOnly } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-mappers/superadmin-dashboard-overview.mapper.js';
import type {
  DashboardBackupRow,
  DashboardPgActivityRow,
  DashboardQuotaRequestRow,
  DashboardTicketRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview-types.js';

function formatBytes(raw: string | number | null | undefined): string {
  const bytes = Number(raw ?? 0);
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes >= 1_073_741_824) return `${(bytes / 1_073_741_824).toFixed(2)} GB`;
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export function buildInfraHealth(params: {
  dbReady: boolean;
  dbLatencyMs: number;
  activeUsers: number;
  failedJobsCount: number;
  pgActivity?: DashboardPgActivityRow;
  latestBackup?: DashboardBackupRow | null;
}) {
  const { dbReady, dbLatencyMs, activeUsers, failedJobsCount, pgActivity, latestBackup } = params;
  const hasBackup = Boolean(latestBackup?.created_at);
  const backupStatusRaw = String(latestBackup?.verification_status ?? '').toUpperCase();
  const backupStatus: 'success' | 'running' | 'failed' | 'none' = !hasBackup
    ? 'none'
    : backupStatusRaw.includes('FAIL')
      ? 'failed'
      : backupStatusRaw.includes('RUN') || backupStatusRaw.includes('PROGRESS')
        ? 'running'
        : 'success';

  const systemHealthScore = !dbReady
    ? 0
    : Math.max(40, 100 - Math.min(40, failedJobsCount * 5) - (hasBackup ? 0 : 10));

  const serverStatus: 'healthy' | 'degraded' | 'down' = !dbReady
    ? 'down'
    : failedJobsCount > 0 || backupStatus === 'failed'
      ? 'degraded'
      : 'healthy';

  const dbConnections = pgActivity
    ? `${Number(pgActivity.active ?? 0)} active / ${Number(pgActivity.total ?? 0)} total`
    : dbReady
      ? 'Connected'
      : 'Disconnected';

  return {
    systemHealthScore,
    infraHealth: {
      uptime: !dbReady ? 'Offline' : serverStatus === 'degraded' ? 'Degraded' : 'Online',
      activeUsers,
      apiLatency: typeof dbLatencyMs === 'number' ? `${dbLatencyMs} ms` : '—',
      lastBackup: hasBackup ? toIsoDateOnly(latestBackup?.created_at) || '—' : '—',
      serverStatus,
      apiErrorRate: '—',
      databaseStatus: (dbReady ? 'healthy' : 'down') as 'healthy' | 'degraded' | 'down',
      dbConnections,
      dbReadLatency: typeof dbLatencyMs === 'number' ? `${dbLatencyMs} ms` : '—',
      dbWriteLatency: '—',
      backupSize: hasBackup ? formatBytes(latestBackup?.size_bytes) : '—',
      backupStatus,
      failedJobsCount,
    },
  };
}

export function buildPendingUpgrades(
  quotaRequestRows: readonly DashboardQuotaRequestRow[],
  openTicketRows: readonly DashboardTicketRow[],
) {
  const fromQuota = quotaRequestRows.map((q) => {
    const fee = Number(q.addon_fee_monthly_inr ?? 0);
    const delta = Math.max(0, Number(q.requested_limit ?? 0) - Number(q.current_limit ?? 0));
    const unit = q.unit?.trim() || 'units';
    return {
      id: `quota-${q.id}`,
      libraryName: q.library_name || 'Platform',
      libraryId: q.library_id || q.id,
      currentPlan: `${q.plan_name || 'Current'} (${Number(q.current_limit ?? 0)} ${unit})`,
      requestedPlan: `${q.resource_type || 'Quota'}: ${Number(q.requested_limit ?? 0)} ${unit}`,
      priceDelta: fee > 0 ? `+₹${fee.toLocaleString('en-IN')}/mo` : `+${delta} ${unit}`,
      requestedAt: toIsoDateOnly(q.requested_at || q.submitted_at || q.updated_at) || '—',
      status: 'pending' as const,
      href: '/superadmin/superadmin_usage/usage_quota_requests',
    };
  });

  const fromTickets = openTicketRows
    .filter((t) => String(t.category ?? '').toLowerCase() === 'plan upgrade request')
    .map((t) => ({
      id: t.id,
      libraryName: t.library_name || 'Platform',
      libraryId: t.library_id || t.id,
      currentPlan: t.current_plan || 'Current Plan',
      requestedPlan: t.subject || 'Plan Upgrade',
      priceDelta: 'Quote pending',
      requestedAt: toIsoDateOnly(t.created_at) || '—',
      status: 'pending' as const,
      href: '/superadmin/superadmin_plans/plans_pricing_catalog',
    }));

  return [...fromQuota, ...fromTickets];
}
