// RESPONSIBILITY: Behavioral unit tests for dashboard-overview KPIs, RAG projection, RBAC, non-fake defaults, BigInt math, LATERAL dedup, interceptor metadata, and fail-closed repository.

import assert from 'node:assert/strict';
import test from 'node:test';

import { INTERCEPTORS_METADATA } from '@nestjs/common/constants.js';
import type { DataSource } from 'typeorm';

import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { SuperadminDashboardOverviewController } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-controllers/superadmin-dashboard-overview.controller.js';
import {
  SuperadminDashboardOverviewForbiddenException,
  SuperadminDashboardOverviewInternalException,
  SuperadminDashboardOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-exceptions/superadmin-dashboard-overview-exceptions.js';
import {
  minorUnitsToMajorWhole,
  toIsoDateOnly,
  toIsoTimestamp,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-mappers/superadmin-dashboard-overview.mapper.js';
import {
  buildAuditClause, buildBranchClause, buildLibraryClause, buildLoginClause,
  buildRoleAssignmentClause, buildSessionClause, buildSubscriptionClause, buildTicketClause,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-where.helper.js';
import { SuperadminDashboardOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-read.repository.js';
import type { DashboardFilterCriteria } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview-types.js';
import { resolveDashboardFilterCriteria } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-mappers/superadmin-dashboard-overview-filters.helper.js';
import { SuperadminDashboardOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-services/superadmin-dashboard-overview.service.js';

function createMockReadRepository(captured?: Array<DashboardFilterCriteria | Date | null | undefined>): SuperadminDashboardOverviewReadRepository {
  return {
    isDatabaseReady: () => true,
    fetchOverviewSnapshot: async (input?: DashboardFilterCriteria | Date | null) => {
      captured?.push(input);
      return {
        dbLatencyMs: 7,
        libStats: { total: 5, active: 4, suspended: 1 },
        branchStats: { total: 12, active: 10 },
        adminStats: { total: 4 },
        staffStats: { total: 18 },
        subStats: { active: 4, mrr_inr: 25000 },
        ticketStats: { active: 2 },
        sessionStats: { active: 9 },
        failedJobStats: { active: 2 },
        pgActivity: { total: 4, active: 1 },
        latestBackup: null,
        recentLibRows: [{ id: 'lib-1', name: 'Apex Library', owner_name: 'Asha Rao', city: 'Pune', status: 'ACTIVE', plan_name: 'Pro', created_at: '2026-12-01T00:00:00.000Z', branch_count: 2, total_seats: 240, student_count: 14, configured_seats: 40 }],
        pendingBranchRows: [{ id: 'br-p1', library_id: 'lib-1', name: 'Pending Annex', city: 'Pune', capacity: 80, status: 'draft', created_at: '2026-12-02T00:00:00.000Z', library_name: 'Apex Library' }],
        recentBranchRows: [{ id: 'br-1', library_id: 'lib-1', name: 'Main Branch', city: 'Pune', capacity: 120, configured_seats: 40, status: 'ACTIVE', created_at: '2026-12-01T00:00:00.000Z', library_name: 'Apex Library', manager_name: 'Vikram Kulkarni', manager_scope: 'branch' }],
        openTicketRows: [{ id: 'tkt-1', library_id: 'lib-1', library_name: 'Apex Library', current_plan: 'Pro', subject: 'Upgrade to Enterprise', priority: 'medium', status: 'open', category: 'Plan Upgrade Request', sla_due_at: null, created_at: '2026-12-09T00:00:00.000Z', updated_at: '2026-12-09T00:00:00.000Z' }],
        loginRows: [{ id: 'log-1', email: 'admin@apex.in', display_name: 'Asha Rao', role_name: 'admin', library_name: 'Apex Library', ip_address: '198.51.100.2', device: 'Chrome', browser: 'macOS', status: 'FAILED', created_at: '2026-12-10T10:00:00.000Z' }],
        auditRows: [{ id: 'aud-1', actor_id: 'u1', actor_role: 'ADMIN', operation: 'MEMBER.CREATED', outcome: 'SUCCESS', ip_address: null, occurred_at: '' }],
        superadminAuditRows: [{ id: 'sa-1', actor_id: 'sa1', actor_role: 'SUPERADMIN', operation: 'FEATURES.TOGGLED', outcome: 'SUCCESS', ip_address: null, occurred_at: '' }],
        failedInvoiceRows: [{ id: 'inv-12345678', library_name: 'Apex Library', amount_minor: 499900, currency: 'INR', payment_status: 'FAILED', updated_at: '2026-12-10T11:00:00.000Z' }],
        expiringSubRows: [],
        failedJobRows: [{ id: 'job-12345678', event_type: 'SUBSCRIPTIONS.SUBSCRIPTION.CREATED', status: 'DEAD_LETTER', attempt_count: 3, updated_at: '2026-12-10T12:00:00.000Z', created_at: '2026-12-10T11:00:00.000Z' }],
        accountOptionRows: [{ value: '00000000-0000-4000-8000-000000000001', label: 'Apex Library' }],
        branchOptionRows: [{ value: '00000000-0000-4000-8000-000000000002', label: 'Main Branch', library_id: '00000000-0000-4000-8000-000000000001' }],
        planOptionRows: [{ value: '00000000-0000-4000-8000-000000000003', label: 'Pro' }],
      };
    },
  } as unknown as SuperadminDashboardOverviewReadRepository;
}

test('dashboard-overview returns KPIs, real libraryId, no fake IP/timestamp, ISO dates, RAG summary, and enforces RBAC', async () => {
  const captured: Array<DashboardFilterCriteria | Date | null | undefined> = [];
  const service = new SuperadminDashboardOverviewService(createMockReadRepository(captured));
  const actor = { actorId: 'superadmin-1', roleId: 'SUPERADMIN', permissions: ['superadmin.dashboard.overview.view'] };

  const json = await service.getOverview(actor, 'json', {
    timeRange: '7d',
    libraryId: '00000000-0000-4000-8000-000000000001',
    status: 'active',
  });
  assert.ok('activeLibraries' in json);
  assert.equal(json.activeLibraries, 4);
  assert.equal(json.totalMrrInr, 25000);
  // 100 - (2 dead-letter * 5) - (no backup * 10) = 80
  assert.equal(json.systemHealthScore, 80);
  assert.equal(json.infraHealth.serverStatus, 'degraded');
  assert.equal(json.infraHealth.backupStatus, 'none');
  assert.equal(json.infraHealth.failedJobsCount, 2);
  assert.equal(json.infraHealth.dbConnections, '1 active / 4 total');
  assert.equal(json.infraHealth.dbReadLatency, '7 ms');
  assert.equal(json.infraHealth.apiErrorRate, '—');
  assert.equal(json.recentLibraries[0]?.students, 14);
  assert.equal(json.recentLibraries[0]?.configuredSeats, 40);
  assert.equal(json.recentLibraries[0]?.totalCapacity, 240);
  assert.equal(json.recentLibraries[0]?.joinedAt, '2026-12-01');
  assert.equal(json.pendingBranches[0]?.libraryId, 'lib-1');
  assert.equal(json.pendingUpgrades[0]?.priceDelta, 'Quote pending');
  assert.equal(json.pendingUpgrades[0]?.href, '/superadmin/superadmin_plans/plans_pricing_catalog');
  assert.equal(json.adminLogins[0]?.role, 'ADMIN');
  assert.equal(json.superadminActivities[0]?.action, 'FEATURES.TOGGLED');
  assert.equal(json.recentActivities[0]?.title, 'MEMBER.CREATED');
  assert.equal(json.superadminActivities[0]?.ipAddress, '');
  assert.equal(json.superadminActivities[0]?.timestamp, '');
  assert.equal(json.alerts.find((a) => a.type === 'payment_failure')?.amount, '₹4,999');
  assert.equal(json.alerts.find((a) => a.type === 'job_failure')?.severity, 'high');
  assert.equal(json.filterOptions.accounts[0]?.label, 'Apex Library');
  assert.equal(json.filterOptions.branches[0]?.libraryId, '00000000-0000-4000-8000-000000000001');
  assert.equal(json.filterOptions.plans[0]?.label, 'Pro');
  const firstCriteria = captured[0] as DashboardFilterCriteria;
  assert.ok(firstCriteria.sinceDate instanceof Date);
  assert.equal(firstCriteria.libraryId, '00000000-0000-4000-8000-000000000001');
  assert.equal(firstCriteria.status, 'active');

  // Filter validation checks: all-time, custom inclusive endDate, inverted range, invalid UUID
  const allTime = resolveDashboardFilterCriteria({ timeRange: 'all' });
  assert.equal(allTime.sinceDate, null);
  assert.equal(allTime.untilDate, null);
  const customOk = resolveDashboardFilterCriteria({ timeRange: 'custom', startDate: '2026-12-01', endDate: '2026-12-05' });
  assert.equal(customOk.sinceDate?.toISOString(), '2026-12-01T00:00:00.000Z');
  assert.equal(customOk.untilDate?.toISOString(), '2026-12-06T00:00:00.000Z');
  assert.throws(
    () => resolveDashboardFilterCriteria({ timeRange: 'custom', startDate: '2026-12-10', endDate: '2026-12-05' }),
    SuperadminDashboardOverviewValidationException,
  );
  assert.throws(
    () => resolveDashboardFilterCriteria({ libraryId: 'not-a-uuid' }),
    SuperadminDashboardOverviewValidationException,
  );

  const rag = await service.getOverview(actor, 'rag');
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /Active Libraries: 4/);
  assert.doesNotMatch(rag.document, /admin@apex\.in|198\.51\.100\.2/);

  await assert.rejects(
    () => service.getOverview({ actorId: 'viewer-1', roleId: 'VIEWER', permissions: [] }),
    (err: unknown) => err instanceof Error && err.message.includes('DASHBOARD.OVERVIEW.FORBIDDEN'),
  );
});

test('dashboard-overview mapper helpers handle BigInt minor units and invalid dates deterministically', () => {
  assert.equal(minorUnitsToMajorWhole('499900'), 4999);
  assert.equal(minorUnitsToMajorWhole('499950'), 5000);
  assert.equal(minorUnitsToMajorWhole(null), 0);
  assert.equal(minorUnitsToMajorWhole('bad'), 0);
  assert.equal(toIsoDateOnly('2026-12-01T10:20:30.000Z'), '2026-12-01');
  assert.equal(toIsoDateOnly('not-a-date'), '');
  assert.equal(toIsoTimestamp(null), '');
});

test('dashboard-overview repository uses LATERAL deduplication, fails closed, and sanitizes DB errors', async () => {
  const uninitRepo = new SuperadminDashboardOverviewReadRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.fetchOverviewSnapshot(), SuperadminDashboardOverviewInternalException);

  const queries: string[] = [];
  const okRepo = new SuperadminDashboardOverviewReadRepository({
    isInitialized: true,
    query: async (sql: string) => { queries.push(sql); return []; },
  } as unknown as DataSource);
  await okRepo.fetchOverviewSnapshot(new Date('2026-12-01T00:00:00.000Z'));
  const libStatsQuery = queries.find((q) => q.includes('AS suspended FROM public.libraries l'));
  assert.ok(libStatsQuery);
  assert.match(libStatsQuery, /l\.created_at >= \$1::timestamptz/);
  const libQuery = queries.find((q) => q.includes('AS plan_name') && q.includes('FROM public.libraries l'));
  assert.ok(libQuery);
  assert.match(libQuery, /LEFT JOIN LATERAL/);
  assert.match(libQuery, /ORDER BY l\.created_at DESC, l\.id DESC/);

  const failingRepo = new SuperadminDashboardOverviewReadRepository({
    isInitialized: true,
    query: async () => { throw new Error('SECRET_CONN_STRING password=abc'); },
  } as unknown as DataSource);
  await assert.rejects(
    () => failingRepo.fetchOverviewSnapshot(),
    (err: unknown) => err instanceof SuperadminDashboardOverviewInternalException && !err.message.includes('SECRET_CONN_STRING'),
  );
});

test('typed exceptions expose errorCode/messageKey and controller binds SuperadminResponseInterceptor', () => {
  assert.equal(new SuperadminDashboardOverviewForbiddenException().errorCode, 'DASHBOARD.OVERVIEW.FORBIDDEN');
  assert.equal(new SuperadminDashboardOverviewValidationException().messageKey, 'errors.validation_failed');
  assert.equal(new SuperadminDashboardOverviewInternalException().errorCode, 'DASHBOARD.OVERVIEW.INTERNAL_ERROR');
  const interceptors = Reflect.getMetadata(INTERCEPTORS_METADATA, SuperadminDashboardOverviewController) as unknown[];
  assert.ok(Array.isArray(interceptors) && interceptors.includes(SuperadminResponseInterceptor));
});

test('where helper avoids duplicate params, excludes deleted libraries, and isolates alerts from loginRole filter', async () => {
  const libId = '00000000-0000-4000-8000-000000000001';
  const branchId = '00000000-0000-4000-8000-000000000002';
  const planId = '00000000-0000-4000-8000-000000000003';
  const empty: DashboardFilterCriteria = {
    timeRange: 'all', sinceDate: null, untilDate: null, libraryId: null, branchId: null, planId: null, status: null, loginRole: null,
  };
  const scoped: DashboardFilterCriteria = { ...empty, libraryId: libId, branchId, planId, status: 'active', loginRole: 'MANAGER' };

  // Unfiltered mode excludes soft-deleted libraries without hiding NULL platform rows
  assert.match(buildBranchClause(empty).andSql, /NOT EXISTS .* ld\.deleted_at IS NOT NULL AND ld\.id = b\.library_id/);
  assert.match(buildSubscriptionClause(empty).andSql, /NOT EXISTS .* ld\.deleted_at IS NOT NULL AND ld\.id = s\.library_id/);
  assert.match(buildTicketClause(empty).andSql, /NOT EXISTS .* ld\.deleted_at IS NOT NULL AND ld\.id::text = t\.library_id/);
  assert.match(buildAuditClause(empty).andSql, /NOT EXISTS .* ld\.deleted_at IS NOT NULL AND ld\.id = a\.library_id/);

  // Branch & subscription clauses emit zero duplicate libraryId/planId/branchId parameters
  const brSql = buildBranchClause(scoped, true);
  assert.deepEqual(brSql.params, [libId, branchId, 'active', planId]);
  const pendBrSql = buildBranchClause(scoped, false);
  assert.deepEqual(pendBrSql.params, [libId, branchId, planId]);
  const subSql = buildSubscriptionClause(scoped);
  assert.deepEqual(subSql.params, [libId, planId, 'active', branchId]);
  assert.match(buildRoleAssignmentClause(scoped).andSql, /rua\.branch_ref_id/);
  assert.match(buildSessionClause(scoped).andSql, /user_sessions\.user_id/);
  assert.match(buildLoginClause(scoped).andSql, /role_info\.role_name/);
  assert.match(buildLibraryClause(scoped).andSql, /l\.status/);

  // Repository runs an extra role-unfiltered login query ONLY when loginRole is set
  const unfilteredCalls: string[] = [];
  const filteredCalls: Array<{ sql: string; params: unknown[] }> = [];
  const repoUnfiltered = new SuperadminDashboardOverviewReadRepository({
    isInitialized: true,
    query: async (sql: string) => {
      if (sql.includes('FROM public.user_login_attempts')) unfilteredCalls.push(sql);
      return [];
    },
  } as unknown as DataSource);
  await repoUnfiltered.fetchOverviewSnapshot(empty);
  assert.equal(unfilteredCalls.length, 1);

  const repoFiltered = new SuperadminDashboardOverviewReadRepository({
    isInitialized: true,
    query: async (sql: string, params: unknown[] = []) => {
      if (sql.includes('FROM public.user_login_attempts')) filteredCalls.push({ sql, params });
      return [];
    },
  } as unknown as DataSource);
  await repoFiltered.fetchOverviewSnapshot({ ...empty, loginRole: 'MANAGER' });
  assert.equal(filteredCalls.length, 2);
  assert.equal(filteredCalls.filter((c) => c.sql.includes("LOWER(COALESCE(role_info.role_name, '')) =")).length, 1);
  assert.equal(filteredCalls.filter((c) => c.params.includes('manager')).length, 1);

  // Service keeps ADMIN failed-login alerts even when loginRole filters adminLogins to MANAGER
  const mockWithAlerts = {
    isDatabaseReady: () => true,
    fetchOverviewSnapshot: async () => ({
      dbLatencyMs: 3,
      recentLibRows: [],
      pendingBranchRows: [],
      recentBranchRows: [],
      openTicketRows: [],
      loginRows: [{ id: 'log-mgr', email: 'mgr@apex.in', display_name: 'Mgr', role_name: 'manager', status: 'SUCCESS', created_at: '2026-12-10T10:00:00.000Z' }],
      alertLoginRows: [
        { id: 'log-mgr', email: 'mgr@apex.in', display_name: 'Mgr', role_name: 'manager', status: 'SUCCESS', created_at: '2026-12-10T10:00:00.000Z' },
        { id: 'log-adm-fail', email: 'admin@apex.in', display_name: 'Adm', role_name: 'admin', status: 'FAILED', created_at: '2026-12-10T10:05:00.000Z' },
      ],
      auditRows: [],
    }),
  } as unknown as SuperadminDashboardOverviewReadRepository;
  const svc = new SuperadminDashboardOverviewService(mockWithAlerts);
  const res = await svc.getOverview(
    { actorId: 'sa-1', roleId: 'SUPERADMIN', permissions: ['superadmin.dashboard.overview.view'] },
    'json',
    { loginRole: 'MANAGER' },
  );
  assert.ok('adminLogins' in res);
  assert.equal(res.adminLogins.length, 1);
  assert.equal(res.adminLogins[0]?.role, 'MANAGER');
  assert.ok(res.alerts.some((a) => a.id === 'alert-log-adm-fail'));
});
