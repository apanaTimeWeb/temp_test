// RESPONSIBILITY: Behavioral unit tests for manager-navigation/navigation-shell (services, repos, RAG redaction, CQRS split, 8-state catalog).
// FLOW: tsx --test -> manager-navigation-shell.spec.ts

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { HttpStatus, NotFoundException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';

import { InMemoryAuthCacheAdapter } from '@/core/authorization/services/core-auth-cache.port.js';
import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';

import { MANAGER_NAVIGATION_ACTIVE_USER_STATUS } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-constants/manager-navigation-shell.constants.js';
import {
  mapManagerNavigationEntitlementsToRag,
  mapManagerNavigationNotificationsToRag,
  mapManagerNavigationProfileToRag,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-mappers/manager-navigation-shell-rag.mapper.js';
import { ManagerNavigationShellService } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-services/manager-navigation-shell.service.js';
import { MANAGER_NAVIGATION_SHELL_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-tests/fixtures/manager-navigation-shell-mock-scenarios.js';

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
    assert.equal(listRes.data[0]?.createdAt, '2026-01-01T00:00:00.000Z');
    assert.match(queries[0]?.sql ?? '', /LEFT JOIN public\.admin_notification_reads nr/);
    assert.match(queries[0]?.sql ?? '', /COALESCE\(nr\.is_read, false\) AS is_read/);
    assert.match(queries[0]?.sql ?? '', /nr\.dismissed_at IS NULL/);
    assert.match(queries[0]?.sql ?? '', /public\.admin_notices/);
    assert.match(queries[0]?.sql ?? '', /UNION ALL/);
    assert.deepEqual(queries[0]?.params, [LIB_A, BR_A, USER_A, 20]);
    assert.match(queries[1]?.sql ?? '', /public\.admin_notices/);
    assert.match(queries[1]?.sql ?? '', /public\.admin_notice_reads/);
    assert.equal(queries[1]?.sql.includes('LIMIT 20'), false);

    const readRes = await svc.markNotificationRead(LIB_A, NOTIF, BR_A, 'req-2', USER_A);
    assert.equal(readRes.data.id, NOTIF);
    assert.match(queries[2]?.sql ?? '', /INSERT INTO public\.admin_notification_reads/);
    assert.match(queries[2]?.sql ?? '', /OR n\.branch_id IS NULL/);
    assert.match(queries[2]?.sql ?? '', /updated_at = NOW\(\)/);
    assert.equal(queries[2]?.sql.includes('UPDATE public.admin_notifications'), false);
    assert.deepEqual(queries[2]?.params, [LIB_A, NOTIF, BR_A, USER_A]);

    const clearRes = await svc.markAllNotificationsRead(LIB_A, BR_A, 'req-3', USER_A);
    assert.equal(clearRes.data.updatedCount, 1);
    assert.match(queries[3]?.sql ?? '', /INSERT INTO public\.admin_notification_reads/);
    assert.match(queries[3]?.sql ?? '', /OR n\.branch_id IS NULL/);
    assert.match(queries[3]?.sql ?? '', /COALESCE\(nr\.is_read, false\) = false/);
    assert.equal(queries[3]?.sql.includes('UPDATE public.admin_notifications'), false);
    assert.deepEqual(queries[3]?.params, [LIB_A, BR_A, USER_A]);
    assert.match(queries[4]?.sql ?? '', /INSERT INTO public\.admin_notice_reads/);
  });

  it('enforces ACTIVE user status and branch_ref_id assignment scope on header profile SQL', async () => {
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
          return [{ display_name: 'Asha Manager', email: 'asha@example.com', library_name: 'Central Library', branch_label: params[2] ? 'Main Branch' : 'All Branches' }];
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
    assert.equal(profileRes.data.libraryName, 'Central Library');
    assert.equal(profileRes.data.branchLabel, 'Main Branch');
    assert.equal(profileRes.data.tenantId, LIB_A);
    assert.equal(profileRes.data.branchId, BR_A);

    const profileCall = queries.find((q) => q.sql.includes('FROM public.users'));
    assert.ok(profileCall);
    assert.match(profileCall.sql, /UPPER\(u\.status\) = \$4/);
    assert.match(profileCall.sql, /rua\.branch_ref_id IS NULL OR rua\.branch_ref_id = \$3::uuid/);
    assert.equal(profileCall.params[3], MANAGER_NAVIGATION_ACTIVE_USER_STATUS);

    const profileAllRes = await svc.getHeaderProfile(LIB_A, USER_A, undefined);
    assert.equal(profileAllRes.data.branchLabel, 'All Branches');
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

    const entRag = mapManagerNavigationEntitlementsToRag(res.data);
    assert.match(entRag, /Plan Tier: Starter/);
    assert.equal(entRag.includes(LIB_A), false);
    assert.equal(entRag.includes(BR_A), false);
  });

  it('scrubs PII/UUIDs from RAG projections and provides complete 8-state mock catalog', () => {
    const notifRag = mapManagerNavigationNotificationsToRag([
      {
        id: NOTIF,
        title: 'Shift Alert',
        message: 'Morning shift opened',
        description: 'Morning shift opened',
        createdAt: '2026-12-27T08:00:00.000Z',
        category: 'Attendance',
        priority: 'high',
        isRead: false,
        read: false,
        branchName: 'Branch A1',
        branch: 'Branch A1',
      },
    ]);
    assert.match(notifRag, /\[UNREAD\]/);
    assert.equal(notifRag.includes(NOTIF), false);

    const profileRag = mapManagerNavigationProfileToRag({
      userName: 'Secret User',
      userEmail: 'private@example.com',
      libraryName: 'Central Library',
      branchLabel: 'Main Branch',
      tenantId: LIB_A,
      branchId: BR_A,
      userId: USER_A,
      photoUrl: null,
    });
    assert.match(profileRag, /Library: Central Library/);
    assert.equal(profileRag.includes('private@example.com'), false);
    assert.equal(profileRag.includes(USER_A), false);
    assert.equal(profileRag.includes(LIB_A), false);
    assert.equal(profileRag.includes(BR_A), false);

    const requiredKeys = [
      'ACTIVE',
      'EMPTY',
      'UNAUTHORIZED',
      'FORBIDDEN',
      'NOT_FOUND',
      'VALIDATION_ERROR',
      'SERVER_500',
      'TIMEOUT',
    ] as const;
    for (const key of requiredKeys) {
      assert.ok(MANAGER_NAVIGATION_SHELL_MOCK_SCENARIOS[key], `Missing scenario ${key}`);
      assert.ok(MANAGER_NAVIGATION_SHELL_MOCK_SCENARIOS[key].envelope.requestId);
    }
    assert.equal(MANAGER_NAVIGATION_SHELL_MOCK_SCENARIOS.ACTIVE.statusCode, HttpStatus.OK);
  });
});
