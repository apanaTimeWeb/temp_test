// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-overview-use-cases.test.ts.

import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateSync } from 'class-validator';

import type { DataSource } from 'typeorm';

import { SuperadminUsageOverviewFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-dto/superadmin-usage-overview-filter.dto.js';
import {
  SuperadminUsageOverviewInternalException,
  SuperadminUsageOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-exceptions/superadmin-usage-overview-exceptions.js';
import {
  LIVE_USAGE_SELECT_SQL,
  mapLiveUsageRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-live-sql.helper.js';
import {
  formatSafeValidationCode,
  mapUsagePgError,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.helpers.js';
import { SuperadminUsageOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.repository.js';
import { createUsageOverviewHarness } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-tests/harness/usage-overview.harness.js';

test('usage-overview lists 12-resource records, computes system aggregates, detail, and RAG output', async () => {
  const { listQuery, detailQuery, summaryQuery, actor } = createUsageOverviewHarness();

  const list = await listQuery.execute(actor, { page: 1, limit: 10 });
  assert.ok('items' in list);
  assert.equal(list.total, 2);
  assert.equal(list.summary.exceededCount, 1);
  assert.equal(list.summary.warningOrCriticalCount, 1);
  assert.equal(list.summary.pendingQuotaRequestsCount, 1);

  const detail = await detailQuery.execute(actor, '20000000-0000-4000-8000-000000000002');
  assert.equal(detail.library.name, 'Nalanda Study Hub');

  const summary = await summaryQuery.execute(actor);
  assert.equal(summary.summary.totalBranchesUsed, 9);

  const rag = await listQuery.execute(actor, { format: 'rag' });
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /Live Quotas Monitor/);
});

test('usage-overview search repository fails closed when DataSource is unavailable and not seeded', async () => {
  const repo = new SuperadminUsageOverviewSearchRepository(undefined);
  await assert.rejects(
    () => repo.allAsync(),
    (err: unknown) => err instanceof SuperadminUsageOverviewInternalException,
  );
  await assert.rejects(
    () => repo.findByIdAsync('lib-1'),
    (err: unknown) => err instanceof SuperadminUsageOverviewInternalException,
  );
});

test('usage-overview search repository fails closed when PostgreSQL query throws', async () => {
  const failingDs = {
    isInitialized: true,
    query: async () => {
      throw new Error('relation missing');
    },
  } as unknown as DataSource;
  const repo = new SuperadminUsageOverviewSearchRepository(failingDs);
  await assert.rejects(
    () => repo.listAsync({ page: 1, limit: 10 }),
    (err: unknown) =>
      err instanceof SuperadminUsageOverviewInternalException &&
      !err.message.includes('relation missing'),
  );
});

test('usage-overview maps live SQL rows, handles unlimited/zero limits, filters/paginates, maps 22P02, and validates DTO bounds', async () => {
  const mappedExceeded = mapLiveUsageRow({
    id: 'lib-1', name: 'Alpha Library', library_status: 'ACTIVE', plan_id: 'plan-1', plan_name: 'Starter',
    branch_limit: 2, admin_limit: null, staff_limit: 0, member_limit: 100, seat_limit: 50, locker_limit: 10,
    storage_limit_bytes: String(5 * 1024 ** 3), sms_credits: 200, whatsapp_credits: 100,
    branches_used: 2, admins_used: 1, staff_used: 3, members_used: 40, seats_used: 12, lockers_used: 2, audit_events_30d: 17,
  }, BigInt(2 * 1024 ** 3));
  assert.match(LIVE_USAGE_SELECT_SQL, /m\.status::text IN \('ACTIVE', 'SUSPENDED', 'PENDING'\)/);
  assert.equal(mappedExceeded.branchUsage.status, 'EXCEEDED_100');
  assert.equal(mappedExceeded.adminUsage.status, 'NORMAL');
  assert.equal(mappedExceeded.adminUsage.details, 'Unlimited in plan');
  assert.equal(mappedExceeded.staffUsage.status, 'NORMAL');
  assert.equal(mappedExceeded.storageUsage.current, 2);
  assert.match(mappedExceeded.storageUsage.details ?? '', /Live disk usage • 2\.00 GB/);
  assert.equal(mappedExceeded.storageUsage.limit, 5);
  assert.equal(mappedExceeded.apiUsage.current, 17);
  assert.equal(mappedExceeded.overagePolicy, 'UPGRADE_REQUIRED');

  const mappedStorageExceeded = mapLiveUsageRow({
    id: 'lib-s', name: 'Storage Heavy', library_status: 'ACTIVE', plan_id: 'plan-s', plan_name: 'Starter',
    branch_limit: 5, admin_limit: null, staff_limit: null, member_limit: 100, seat_limit: null, locker_limit: null,
    storage_limit_bytes: '100', sms_credits: 0, whatsapp_credits: 0,
    branches_used: 1, admins_used: 1, staff_used: 0, members_used: 1, seats_used: 0, lockers_used: 0, audit_events_30d: 0,
  }, 140n);
  assert.equal(mappedStorageExceeded.storageUsage.status, 'EXCEEDED_100');
  assert.equal(mappedStorageExceeded.overagePolicy, 'UPGRADE_REQUIRED');
  assert.match(mappedStorageExceeded.storageUsage.details ?? '', /140 B/);

  const mappedNormal = mapLiveUsageRow({
    id: 'lib-2', name: 'Beta Library', library_status: 'ACTIVE', plan_id: 'plan-2', plan_name: 'Pro',
    branch_limit: 5, admin_limit: 2, staff_limit: 10, member_limit: 500, seat_limit: 200, locker_limit: 50,
    storage_limit_bytes: null, sms_credits: 0, whatsapp_credits: 0,
    branches_used: 1, admins_used: 1, staff_used: 2, members_used: 50, seats_used: 40, lockers_used: 5, audit_events_30d: 4,
  });
  const ds = {
    isInitialized: true,
    query: async () => [
      { id: 'lib-1', name: 'Alpha Library', library_status: 'ACTIVE', plan_id: 'plan-1', plan_name: 'Starter', branch_limit: 2, admin_limit: null, staff_limit: 0, member_limit: 100, seat_limit: 50, locker_limit: 10, storage_limit_bytes: null, sms_credits: 0, whatsapp_credits: 0, branches_used: 2, admins_used: 1, staff_used: 0, members_used: 0, seats_used: 0, lockers_used: 0, audit_events_30d: 0 },
      { id: 'lib-2', name: 'Beta Library', library_status: 'ACTIVE', plan_id: 'plan-2', plan_name: 'Pro', branch_limit: 5, admin_limit: 2, staff_limit: 10, member_limit: 500, seat_limit: 200, locker_limit: 50, storage_limit_bytes: null, sms_credits: 0, whatsapp_credits: 0, branches_used: 1, admins_used: 1, staff_used: 2, members_used: 50, seats_used: 40, lockers_used: 5, audit_events_30d: 4 },
    ],
  } as unknown as DataSource;
  const repo = new SuperadminUsageOverviewSearchRepository(ds);
  const filtered = await repo.listAsync({ search: 'beta', planTier: 'pro', severity: 'NORMAL', page: 1, limit: 1 });
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items[0]?.id, mappedNormal.id);

  assert.equal(formatSafeValidationCode('USAGE.OVERVIEW.INVALID_FILTER', [{ path: ['page'] }, { path: ['bad-key'] }]), 'USAGE.OVERVIEW.INVALID_FILTER:page');
  assert.throws(() => mapUsagePgError({ code: '22P02' }), SuperadminUsageOverviewValidationException);
  assert.throws(
    () => mapUsagePgError({ message: 'SECRET SQL LEAK' }),
    (err: unknown) => err instanceof SuperadminUsageOverviewInternalException && err.message === 'USAGE.OVERVIEW.QUERY_FAILED',
  );

  const dto = new SuperadminUsageOverviewFilterDto();
  dto.page = 10001;
  assert.ok(validateSync(dto).length > 0);
  dto.page = 1;
  dto.format = 'json';
  assert.equal(validateSync(dto).length, 0);
});
