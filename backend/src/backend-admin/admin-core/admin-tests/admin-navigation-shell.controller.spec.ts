// RESPONSIBILITY: Unit specification for AdminNavigationShellController and AdminNavigationShellService.
// FLOW: node --test -> AdminNavigationShellController -> AdminNavigationShellService -> mock DataSource

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BadRequestException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';

import { AdminNavigationShellController } from '@/backend-admin/admin-core/admin-controllers/admin-navigation-shell.controller.js';
import { AdminNavigationShellService } from '@/backend-admin/admin-core/admin-services/admin-navigation-shell.service.js';

import type { DataSource } from 'typeorm';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const NOTIF_ID = '33333333-3333-4333-8333-333333333333';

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
      [{ id: NOTIF_ID, title: 'Urgent', message: 'Alert', category: 'SECURITY', priority: 'URGENT', is_read: false, created_at: new Date('2026-01-01T00:00:00.000Z'), branch_name: 'Main Branch' }],
    ]);
    const controller = new AdminNavigationShellController(new AdminNavigationShellService(dataSource));
    const res = await controller.listNotifications(LIBRARY_ID);
    const items = res.data as Array<{ priority: string; read: boolean }>;
    assert.equal(items[0]?.priority, 'high');
    assert.equal(items[0]?.read, false);
    assert.match(calls[0]?.sql ?? '', /n\.priority::text/);
    assert.match(calls[0]?.sql ?? '', /ORDER BY n\.created_at DESC, n\.id DESC/);
  });

  it('updates admin_notifications without non-existent read_at column when marking all read', async () => {
    const { dataSource, calls } = createMockDataSource([[{ id: NOTIF_ID }]]);
    const controller = new AdminNavigationShellController(new AdminNavigationShellService(dataSource));
    const res = await controller.markAllNotificationsRead(LIBRARY_ID, { libraryId: LIBRARY_ID, branchId: BRANCH_ID, roles: ['ADMIN'] });
    assert.equal(res.data.updatedCount, 1);
    assert.equal(calls[0]?.sql.includes('read_at'), false);
    assert.deepEqual(calls[0]?.params, [LIBRARY_ID, BRANCH_ID]);
  });

  it('validates uuid, enforces branch scope, and avoids read_at on markNotificationRead', async () => {
    const { dataSource, calls } = createMockDataSource([[{ id: NOTIF_ID }], []]);
    const controller = new AdminNavigationShellController(new AdminNavigationShellService(dataSource));
    await assert.rejects(() => controller.markNotificationRead(LIBRARY_ID, undefined, 'not-a-uuid'), BadRequestException);
    const res = await controller.markNotificationRead(LIBRARY_ID, { libraryId: LIBRARY_ID, branchId: BRANCH_ID, roles: ['ADMIN'] }, NOTIF_ID);
    assert.equal(res.data.id, NOTIF_ID);
    assert.equal(calls[0]?.sql.includes('read_at'), false);
    assert.deepEqual(calls[0]?.params, [LIBRARY_ID, NOTIF_ID, BRANCH_ID]);

    await assert.rejects(() => controller.markNotificationRead(LIBRARY_ID, { libraryId: LIBRARY_ID, branchId: BRANCH_ID, roles: ['ADMIN'] }, NOTIF_ID), NotFoundException);
  });
});
