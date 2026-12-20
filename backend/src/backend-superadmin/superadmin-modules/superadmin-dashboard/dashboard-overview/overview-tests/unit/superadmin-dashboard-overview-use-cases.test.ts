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
import { SuperadminDashboardOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-read.repository.js';
import { SuperadminDashboardOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-services/superadmin-dashboard-overview.service.js';

function createMockReadRepository(capturedSinceDates?: Array<Date | null | undefined>): SuperadminDashboardOverviewReadRepository {
  return {
    isDatabaseReady: () => true,
    fetchOverviewSnapshot: async (sinceDate?: Date | null) => {
      capturedSinceDates?.push(sinceDate);
      return {
        dbLatencyMs: 7,
        libStats: { total: 5, active: 4, suspended: 1 },
        branchStats: { total: 12, active: 10 },
        adminStats: { total: 4 },
        staffStats: { total: 18 },
        subStats: { active: 4, mrr_inr: 25000 },
        ticketStats: { active: 2 },
        sessionStats: { active: 9 },
        recentLibRows: [{ id: 'lib-1', name: 'Apex Library', owner_name: 'Asha Rao', city: 'Pune', status: 'ACTIVE', plan_name: 'Pro', created_at: '2026-12-01T00:00:00.000Z', branch_count: 2, total_seats: 240 }],
        pendingBranchRows: [{ id: 'br-p1', library_id: 'lib-1', name: 'Pending Annex', city: 'Pune', capacity: 80, status: 'draft', created_at: '2026-12-02T00:00:00.000Z', library_name: 'Apex Library' }],
        recentBranchRows: [{ id: 'br-1', library_id: 'lib-1', name: 'Main Branch', city: 'Pune', capacity: 120, status: 'ACTIVE', created_at: '2026-12-01T00:00:00.000Z', library_name: 'Apex Library', manager_name: 'Vikram Kulkarni' }],
        openTicketRows: [],
        loginRows: [{ id: 'log-1', email: 'admin@apex.in', display_name: 'Asha Rao', library_name: 'Apex Library', ip_address: '198.51.100.2', device: 'Chrome', browser: 'macOS', status: 'FAILED', created_at: '2026-12-10T10:00:00.000Z' }],
        auditRows: [{ id: 'aud-1', actor_id: 'u1', actor_role: 'SUPERADMIN', operation: 'SYSTEM.CHECK', outcome: 'SUCCESS', ip_address: null, occurred_at: '' }],
        failedInvoiceRows: [{ id: 'inv-12345678', library_name: 'Apex Library', amount_minor: 499900, currency: 'INR', payment_status: 'FAILED', updated_at: '2026-12-10T11:00:00.000Z' }],
        expiringSubRows: [],
      };
    },
  } as unknown as SuperadminDashboardOverviewReadRepository;
}

test('dashboard-overview returns KPIs, real libraryId, no fake IP/timestamp, ISO dates, RAG summary, and enforces RBAC', async () => {
  const capturedSinceDates: Array<Date | null | undefined> = [];
  const service = new SuperadminDashboardOverviewService(createMockReadRepository(capturedSinceDates));
  const actor = { actorId: 'superadmin-1', roleId: 'SUPERADMIN', permissions: ['superadmin.dashboard.overview.view'] };

  const json = await service.getOverview(actor, 'json', '7d');
  assert.ok('activeLibraries' in json);
  assert.equal(json.activeLibraries, 4);
  assert.equal(json.totalMrrInr, 25000);
  assert.equal(json.systemHealthScore, 100);
  assert.equal(json.infraHealth.dbReadLatency, '7 ms');
  assert.equal(json.recentLibraries[0]?.joinedAt, '2026-12-01');
  assert.equal(json.pendingBranches[0]?.libraryId, 'lib-1');
  assert.equal(json.superadminActivities[0]?.ipAddress, '');
  assert.equal(json.superadminActivities[0]?.timestamp, '');
  assert.equal(json.alerts.find((a) => a.type === 'payment_failure')?.amount, '₹4,999');
  assert.ok(capturedSinceDates[0] instanceof Date);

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
  const libQuery = queries.find((q) => q.includes('FROM public.libraries l'));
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
