// RESPONSIBILITY: Unit specification for AdminNavigationShellController and AdminNavigationShellService.
// FLOW: node --test -> AdminNavigationShellController -> AdminNavigationShellService -> mock DataSource

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BadRequestException, ForbiddenException, NotFoundException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';

import { AdminNavigationShellController } from '@/backend-admin/admin-core/admin-controllers/admin-navigation-shell.controller.js';
import { AdminNavigationShellService } from '@/backend-admin/admin-core/admin-services/admin-navigation-shell.service.js';
import { InMemoryAuthCacheAdapter } from '@/core/authorization/services/core-auth-cache.port.js';
import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';

import type { DataSource } from 'typeorm';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const NOTIF_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';

function createMockDataSource(results: unknown[] = []) {
  const calls: Array<{ sql: string; params: unknown[] }> = [];
  let idx = 0;
  const dataSource = {
    isInitialized: true,
    async query(sql: string, params: unknown[] = []) {
      calls.push({ sql, params });
      return results[idx++] ?? [];
    },
  };
  return { dataSource: dataSource as unknown as DataSource, calls };
}

describe('AdminNavigationShellController', () => {
  it('throws ServiceUnavailableException when datasource is missing', async () => {
    const controller = new AdminNavigationShellController(new AdminNavigationShellService(undefined));
    await assert.rejects(() => controller.listBranches(LIBRARY_ID), ServiceUnavailableException);
  });

  it('lists active tenant branches scoped to authorized branch with enum cast and tie-breaker', async () => {
    const { dataSource, calls } = createMockDataSource([
      [{ id: BRANCH_ID, branch_id: BRANCH_ID, name: 'Main Branch', code: 'MAIN', city: 'Pune', status: 'ACTIVE' }],
    ]);
    const controller = new AdminNavigationShellController(new AdminNavigationShellService(dataSource));
    const res = await controller.listBranches(LIBRARY_ID, { libraryId: LIBRARY_ID, branchId: BRANCH_ID, roles: ['ADMIN'] });
    assert.equal(res.success, true);
    assert.equal((res.data as Array<{ name: string }>)[0]?.name, 'Main Branch');
    assert.equal((res.data as Array<{ isMain: boolean }>)[0]?.isMain, true);
    assert.match(calls[0]?.sql ?? '', /abs\.status::text/);
    assert.match(calls[0]?.sql ?? '', /ORDER BY b\.created_at ASC, b\.id ASC/);
    assert.deepEqual(calls[0]?.params, [LIBRARY_ID, BRANCH_ID]);
  });

  it('maps HIGH and URGENT notification priorities accurately with enum cast and tie-breaker', async () => {
    const { dataSource, calls } = createMockDataSource([
      [{ total: 1 }],
      [{ id: NOTIF_ID, title: 'Urgent', message: 'Alert', category: 'SECURITY', priority: 'URGENT', is_read: false, created_at: new Date('2026-01-01T00:00:00.000Z'), branch_name: 'Main Branch' }],
    ]);
    const controller = new AdminNavigationShellController(new AdminNavigationShellService(dataSource));
    const res = await controller.listNotifications(LIBRARY_ID);
    const items = res.data as Array<{ priority: string; read: boolean }>;
    assert.equal(items[0]?.priority, 'high');
    assert.equal(items[0]?.read, false);
    assert.match(calls[1]?.sql ?? '', /n\.priority::text/);
    assert.match(calls[1]?.sql ?? '', /public\.admin_notices/);
    assert.match(calls[1]?.sql ?? '', /UNION ALL/);
    assert.match(calls[1]?.sql ?? '', /ORDER BY created_at DESC, id DESC/);
  });

  it('updates admin_notifications without non-existent read_at column when marking all read', async () => {
    const { dataSource, calls } = createMockDataSource([[{ id: NOTIF_ID }]]);
    const controller = new AdminNavigationShellController(new AdminNavigationShellService(dataSource));
    const res = await controller.markAllNotificationsRead(LIBRARY_ID, { libraryId: LIBRARY_ID, branchId: BRANCH_ID, roles: ['ADMIN'] });
    assert.equal(res.data.updatedCount, 1);
    assert.equal(calls[0]?.sql.includes('read_at'), false);
    assert.equal(calls[0]?.sql.includes('OR branch_id IS NULL'), false);
    assert.deepEqual(calls[0]?.params, [LIBRARY_ID, BRANCH_ID]);
  });

  it('validates uuid, enforces branch scope, and avoids read_at on legacy fallback markNotificationRead', async () => {
    const { dataSource, calls } = createMockDataSource([[{ id: NOTIF_ID }], []]);
    const controller = new AdminNavigationShellController(new AdminNavigationShellService(dataSource));
    await assert.rejects(() => controller.markNotificationRead(LIBRARY_ID, undefined, 'not-a-uuid'), BadRequestException);
    const res = await controller.markNotificationRead(LIBRARY_ID, { libraryId: LIBRARY_ID, branchId: BRANCH_ID, roles: ['ADMIN'] }, NOTIF_ID);
    assert.equal(res.data.id, NOTIF_ID);
    assert.equal(calls[0]?.sql.includes('read_at'), false);
    assert.equal(calls[0]?.sql.includes('OR branch_id IS NULL'), false);
    assert.deepEqual(calls[0]?.params, [LIBRARY_ID, NOTIF_ID, BRANCH_ID]);

    await assert.rejects(() => controller.markNotificationRead(LIBRARY_ID, { libraryId: LIBRARY_ID, branchId: BRANCH_ID, roles: ['ADMIN'] }, NOTIF_ID), NotFoundException);
  });

  it('uses per-user admin_notification_reads without mutating shared admin_notifications when actorId is present', async () => {
    const { dataSource, calls } = createMockDataSource([
      [{ total: 2 }],
      [{ id: NOTIF_ID, title: 'Lib Wide', message: 'Alert', category: 'SECURITY', priority: 'HIGH', is_read: false, created_at: new Date('2026-01-01T00:00:00.000Z'), branch_name: 'All Branches' }],
      [[{ id: NOTIF_ID }], 1],
      [[], 0],
      [[{ id: NOTIF_ID }], 1],
    ]);
    const controller = new AdminNavigationShellController(new AdminNavigationShellService(dataSource));
    const tenantCtx = { libraryId: LIBRARY_ID, actorId: ACTOR_ID, branchId: BRANCH_ID, roles: ['ADMIN'] };

    const listRes = await controller.listNotifications(LIBRARY_ID, tenantCtx);
    assert.equal((listRes.data as Array<{ read: boolean }>)[0]?.read, false);
    assert.match(calls[0]?.sql ?? '', /LEFT JOIN public\.admin_notification_reads nr/);
    assert.match(calls[0]?.sql ?? '', /COALESCE\(nr\.is_read, false\) = false/);
    assert.match(calls[1]?.sql ?? '', /COALESCE\(nr\.is_read, false\) AS is_read/);
    assert.match(calls[1]?.sql ?? '', /nr\.dismissed_at IS NULL/);
    assert.match(calls[1]?.sql ?? '', /public\.admin_notices/);
    assert.deepEqual(calls[1]?.params, [LIBRARY_ID, BRANCH_ID, ACTOR_ID]);

    const markAllRes = await controller.markAllNotificationsRead(LIBRARY_ID, tenantCtx);
    assert.equal(markAllRes.data.updatedCount, 1);
    assert.match(calls[2]?.sql ?? '', /INSERT INTO public\.admin_notification_reads/);
    assert.match(calls[2]?.sql ?? '', /OR n\.branch_id IS NULL/);
    assert.match(calls[2]?.sql ?? '', /updated_at = NOW\(\)/);
    assert.equal(calls[2]?.sql.includes('UPDATE public.admin_notifications'), false);
    assert.deepEqual(calls[2]?.params, [LIBRARY_ID, BRANCH_ID, ACTOR_ID]);
    assert.match(calls[3]?.sql ?? '', /INSERT INTO public\.admin_notice_reads/);

    const markOneRes = await controller.markNotificationRead(LIBRARY_ID, tenantCtx, NOTIF_ID);
    assert.equal(markOneRes.data.id, NOTIF_ID);
    assert.match(calls[4]?.sql ?? '', /INSERT INTO public\.admin_notification_reads/);
    assert.match(calls[4]?.sql ?? '', /OR n\.branch_id IS NULL/);
    assert.match(calls[4]?.sql ?? '', /updated_at = NOW\(\)/);
    assert.equal(calls[4]?.sql.includes('UPDATE public.admin_notifications'), false);
    assert.deepEqual(calls[4]?.params, [LIBRARY_ID, NOTIF_ID, BRANCH_ID, ACTOR_ID]);
  });

  it('returns tenant/branch-scoped ADMIN entitlements without leaking libraryId/branchId and rejects foreign branchId', async () => {
    const controllerNoService = new AdminNavigationShellController(new AdminNavigationShellService(undefined));
    await assert.rejects(() => controllerNoService.getEntitlements(undefined), UnauthorizedException);
    await assert.rejects(() => controllerNoService.getEntitlements(LIBRARY_ID), ServiceUnavailableException);

    const fakeDs = {
      isInitialized: true,
      async query(sql: string) {
        if (sql.includes('superadmin_features_overview_records')) return [];
        if (sql.includes('superadmin_features_tenant_overrides_records')) {
          return [{
            id: 'ov-adm-1',
            tenant_id: LIBRARY_ID,
            branch_id: BRANCH_ID,
            portal_scope: 'ADMIN',
            module_id: 'admin:lockers-matrix',
            override_status: 'Force_Disabled',
            expires_at: null,
            updated_at: '2026-12-22T01:00:00.000Z',
          }];
        }
        if (sql.includes('FROM public.libraries')) return [{ plan_tier: 'STARTER' }];
        return [];
      },
    } as unknown as DataSource;

    const entitlements = new CoreFeatureEntitlementService(fakeDs, new InMemoryAuthCacheAdapter());
    const controller = new AdminNavigationShellController(new AdminNavigationShellService(fakeDs, entitlements));
    const tenantCtx = { libraryId: LIBRARY_ID, branchId: BRANCH_ID, roles: ['ADMIN'] };

    await assert.rejects(
      () => controller.getEntitlements(LIBRARY_ID, tenantCtx, '99999999-9999-4999-8999-999999999999'),
      ForbiddenException,
    );

    const res = await controller.getEntitlements(LIBRARY_ID, tenantCtx);
    assert.equal(res.success, true);
    assert.equal(res.data.portal, 'ADMIN');
    assert.equal(res.data.planTier, 'Starter');
    assert.equal('libraryId' in res.data, false);
    assert.equal('branchId' in res.data, false);
    assert.ok(res.data.hiddenKeys.includes('admin:lockers-matrix'));
    assert.ok(res.data.lockedKeys.includes('admin:accounting-expenses'));
    assert.ok(res.data.enabledKeys.includes('admin:dashboard-overview'));
  });
});
