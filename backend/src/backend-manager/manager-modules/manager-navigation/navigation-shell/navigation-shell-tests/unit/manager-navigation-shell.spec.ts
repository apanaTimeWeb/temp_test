// RESPONSIBILITY: Behavioral unit tests for manager-navigation/navigation-shell.
// FLOW: tsx --test -> manager-navigation-shell.spec.ts

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { NotFoundException, UnauthorizedException } from '@nestjs/common';

import { ManagerNavigationShellService } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-services/manager-navigation-shell.service.js';

const LIB_A = '11111111-1111-4111-8111-111111111111';
const BR_A = '33333333-3333-4333-8333-333333333333';
const NOTIF = '66666666-6666-4666-8666-666666666666';

describe('ManagerNavigationShellService unit suite', () => {
  it('rejects missing tenant/actor (401), bumps revision, and returns 404 on 0-row read update', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const fakeDs = {
      isInitialized: true,
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('UPDATE public.admin_notifications') && params[1] === NOTIF) return [];
        return [];
      },
    };
    const svc = new ManagerNavigationShellService(fakeDs as never);
    await assert.rejects(() => svc.listNotifications(undefined, undefined), UnauthorizedException);
    await assert.rejects(() => svc.getHeaderProfile(LIB_A, undefined, BR_A), UnauthorizedException);
    await assert.rejects(() => svc.markNotificationRead(LIB_A, NOTIF, BR_A), NotFoundException);
    assert.equal(queries.some((q) => q.sql.includes('revision = revision + 1')), true);
  });

  it('unwraps TypeORM [rows, count] tuples for read/clear-all and returns verified header profile', async () => {
    const USER_A = '77777777-7777-4777-8777-777777777777';
    const fakeDs = {
      isInitialized: true,
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('is_read = false')) return [[{ id: NOTIF }, { id: '88888888-8888-4888-8888-888888888888' }], 2];
        if (sql.includes('UPDATE public.admin_notifications')) return [[{ id: String(params[1]) }], 1];
        if (sql.includes('FROM public.users')) {
          return [{ display_name: 'Asha Manager', email: 'asha@example.com', branch_label: 'Main Branch' }];
        }
        return [];
      },
    };
    const svc = new ManagerNavigationShellService(fakeDs as never);
    const readRes = await svc.markNotificationRead(LIB_A, NOTIF, BR_A);
    assert.equal(readRes.data.id, NOTIF);
    const clearRes = await svc.markAllNotificationsRead(LIB_A, BR_A);
    assert.equal(clearRes.data.updatedCount, 2);
    const profileRes = await svc.getHeaderProfile(LIB_A, USER_A, BR_A);
    assert.equal(profileRes.data.userName, 'Asha Manager');
    assert.equal(profileRes.data.branchLabel, 'Main Branch');
    assert.equal(profileRes.data.tenantId, LIB_A);
    assert.equal(profileRes.data.branchId, BR_A);
  });
});
