// RESPONSIBILITY: Behavioral unit tests for manager-navigation/navigation-shell.
// FLOW: tsx --test -> manager-navigation-shell.spec.ts

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { NotFoundException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';

import { InMemoryAuthCacheAdapter } from '@/core/authorization/services/core-auth-cache.port.js';
import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';

import { ManagerNavigationShellService } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-services/manager-navigation-shell.service.js';

const LIB_A = '11111111-1111-4111-8111-111111111111';
const BR_A = '33333333-3333-4333-8333-333333333333';
const NOTIF = '66666666-6666-4666-8666-666666666666';
const USER_A = '77777777-7777-4777-8777-777777777777';

describe('ManagerNavigationShellService unit suite', () => {
  it('rejects missing tenant/actor (401) and returns 404 on 0-row or dismissed read update', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const fakeDs = {
      isInitialized: true,
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        return [];
      },
    };
    const svc = new ManagerNavigationShellService(fakeDs as never);
    await assert.rejects(() => svc.listNotifications(undefined, undefined), UnauthorizedException);
    await assert.rejects(() => svc.listNotifications(LIB_A, BR_A), UnauthorizedException);
    await assert.rejects(() => svc.markNotificationRead(LIB_A, NOTIF, BR_A), UnauthorizedException);
    await assert.rejects(() => svc.markAllNotificationsRead(LIB_A, BR_A), UnauthorizedException);
    await assert.rejects(() => svc.getHeaderProfile(LIB_A, undefined, BR_A), UnauthorizedException);
    await assert.rejects(() => svc.markNotificationRead(LIB_A, NOTIF, BR_A, 'req-404', USER_A), NotFoundException);
    assert.match(queries[0]?.sql ?? '', /nr\.dismissed_at IS NULL/);
    assert.match(queries[0]?.sql ?? '', /WHERE public\.admin_notification_reads\.dismissed_at IS NULL/);
  });

  it('uses per-user admin_notification_reads allowing branch managers to read and mark-read library-wide alerts', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const fakeDs = {
      isInitialized: true,
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('SELECT n.id::text AS id')) {
          return [{ id: NOTIF, title: 'System', message: 'Alert', category: 'General', priority: 'HIGH', is_read: false, created_at: new Date('2026-01-01T00:00:00.000Z'), branch_name: 'All Branches' }];
        }
        if (sql.includes('INSERT INTO public.admin_notification_reads')) return [[{ id: NOTIF }], 1];
        return [];
      },
    };
    const svc = new ManagerNavigationShellService(fakeDs as never);
    const listRes = await svc.listNotifications(LIB_A, BR_A, 'req-1', USER_A);
    assert.equal(listRes.data[0]?.isRead, false);
    assert.match(queries[0]?.sql ?? '', /LEFT JOIN public\.admin_notification_reads nr/);
    assert.match(queries[0]?.sql ?? '', /COALESCE\(nr\.is_read, false\) AS is_read/);
    assert.match(queries[0]?.sql ?? '', /nr\.dismissed_at IS NULL/);
    assert.deepEqual(queries[0]?.params, [LIB_A, BR_A, USER_A]);

    const readRes = await svc.markNotificationRead(LIB_A, NOTIF, BR_A, 'req-2', USER_A);
    assert.equal(readRes.data.id, NOTIF);
    assert.match(queries[1]?.sql ?? '', /INSERT INTO public\.admin_notification_reads/);
    assert.match(queries[1]?.sql ?? '', /OR n\.branch_id IS NULL/);
    assert.match(queries[1]?.sql ?? '', /updated_at = NOW\(\)/);
    assert.equal(queries[1]?.sql.includes('UPDATE public.admin_notifications'), false);
    assert.deepEqual(queries[1]?.params, [LIB_A, NOTIF, BR_A, USER_A]);

    const clearRes = await svc.markAllNotificationsRead(LIB_A, BR_A, 'req-3', USER_A);
    assert.equal(clearRes.data.updatedCount, 1);
    assert.match(queries[2]?.sql ?? '', /INSERT INTO public\.admin_notification_reads/);
    assert.match(queries[2]?.sql ?? '', /OR n\.branch_id IS NULL/);
    assert.match(queries[2]?.sql ?? '', /COALESCE\(nr\.is_read, false\) = false/);
    assert.equal(queries[2]?.sql.includes('UPDATE public.admin_notifications'), false);
    assert.deepEqual(queries[2]?.params, [LIB_A, BR_A, USER_A]);
  });

  it('unwraps TypeORM [rows, count] tuples for read/clear-all and returns verified tenant-scoped header profile', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const fakeDs = {
      isInitialized: true,
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('INSERT INTO public.admin_notification_reads') && params.length === 3) {
          return [[{ id: NOTIF }, { id: '88888888-8888-4888-8888-888888888888' }], 2];
        }
        if (sql.includes('INSERT INTO public.admin_notification_reads') && params.length === 4) {
          return [[{ id: String(params[1]) }], 1];
        }
        if (sql.includes('FROM public.users')) {
          return [{ display_name: 'Asha Manager', email: 'asha@example.com', branch_label: params[2] ? 'Main Branch' : 'All Branches' }];
        }
        return [];
      },
    };
    const svc = new ManagerNavigationShellService(fakeDs as never);
    const readRes = await svc.markNotificationRead(LIB_A, NOTIF, BR_A, 'req-read', USER_A);
    assert.equal(readRes.data.id, NOTIF);
    const clearRes = await svc.markAllNotificationsRead(LIB_A, BR_A, 'req-clear', USER_A);
    assert.equal(clearRes.data.updatedCount, 2);
    const profileRes = await svc.getHeaderProfile(LIB_A, USER_A, BR_A);
    assert.equal(profileRes.data.userName, 'Asha Manager');
    assert.equal(profileRes.data.branchLabel, 'Main Branch');
    assert.equal(profileRes.data.tenantId, LIB_A);
    assert.equal(profileRes.data.branchId, BR_A);
    const profileAllRes = await svc.getHeaderProfile(LIB_A, USER_A, undefined);
    assert.equal(profileAllRes.data.branchLabel, 'All Branches');
    const profileSql = queries.find((q) => q.sql.includes('FROM public.users'))?.sql ?? '';
    assert.match(profileSql, /role_user_assignments/);
    assert.match(profileSql, /THEN 'All Branches'/);
  });

  it('returns branch-scoped MANAGER entitlements without leaking libraryId/branchId and fails closed', async () => {
    const svcNoEntitlements = new ManagerNavigationShellService(undefined);
    await assert.rejects(() => svcNoEntitlements.getEntitlements(undefined, BR_A), UnauthorizedException);
    await assert.rejects(() => svcNoEntitlements.getEntitlements(LIB_A, BR_A), ServiceUnavailableException);

    const fakeDs = {
      isInitialized: true,
      query: async (sql: string) => {
        if (sql.includes('superadmin_features_overview_records')) return [];
        if (sql.includes('superadmin_features_tenant_overrides_records')) {
          return [{
            id: 'ov-mgr-1',
            tenant_id: LIB_A,
            branch_id: BR_A,
            portal_scope: 'MANAGER',
            module_id: 'manager:accounting-expenses',
            override_status: 'Force_Disabled',
            expires_at: null,
            updated_at: '2026-12-22T01:00:00.000Z',
          }];
        }
        if (sql.includes('FROM public.libraries')) {
          return [{
            plan_tier: 'STARTER',
            subscription_status: 'ACTIVE',
            is_expired: false,
            is_future: false,
            library_status: 'ACTIVE',
          }];
        }
        return [];
      },
    };
    const entitlements = new CoreFeatureEntitlementService(fakeDs as never, new InMemoryAuthCacheAdapter());
    const svc = new ManagerNavigationShellService(fakeDs as never, entitlements);
    const res = await svc.getEntitlements(LIB_A, BR_A, 'req-mgr-ent-1');
    assert.equal(res.success, true);
    assert.equal(res.data.portal, 'MANAGER');
    assert.equal(res.data.planTier, 'Starter');
    assert.equal('libraryId' in res.data, false);
    assert.equal('branchId' in res.data, false);
    assert.ok(res.data.hiddenKeys.includes('manager:accounting-expenses'));
    assert.ok(res.data.lockedKeys.includes('manager:lockers-management'));
    assert.ok(res.data.enabledKeys.includes('manager:dashboard-overview'));
  });
});
