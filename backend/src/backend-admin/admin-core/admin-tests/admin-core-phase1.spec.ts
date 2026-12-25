// RESPONSIBILITY: Unit regression tests verifying Phase 1 core fixes (503 preservation, validationErrors object, DELETE+query idempotency, branchId entitlement guard, TypeORM tuple unwrapping).
// FLOW: node --test -> CoreApiExceptionFilter / AdminCoreIdempotencyInterceptor / AdminNavigationShellService / CoreFeatureEntitlementGuard

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BadRequestException, ForbiddenException, ServiceUnavailableException, type ArgumentsHost, type ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';

import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';
import { AdminCoreIdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { AdminNavigationShellService } from '@/backend-admin/admin-core/admin-services/admin-navigation-shell.service.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { REQUIRE_FEATURE_METADATA_KEY } from '@/core/feature-governance/core-require-feature.decorator.js';

import type { DataSource } from 'typeorm';
import type { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_A = '22222222-2222-4222-8222-222222222222';
const BRANCH_B = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const IDEM_KEY = '55555555-5555-4555-8555-555555555555';

describe('Phase 1 Core Regression Suite', () => {
  it('CoreApiExceptionFilter preserves 503 status, safe domain messages, and object-shaped validationErrors', () => {
    const filter = new CoreApiExceptionFilter();
    const run = (ex: unknown) => {
      let status = 0;
      let body: Record<string, unknown> = {};
      const host = {
        switchToHttp: () => ({
          getResponse: () => ({
            headersSent: false,
            setHeader: () => undefined,
            status: (code: number) => ({ json: (b: Record<string, unknown>) => { status = code; body = b; } }),
          }),
          getRequest: () => ({ method: 'GET', url: '/api/v1/admin/test', headers: {} }),
        }),
      } as unknown as ArgumentsHost;
      filter.catch(ex, host);
      return { status, body };
    };

    const r503 = run(new ServiceUnavailableException({ errorCode: 'ADMIN_DB_UNAVAILABLE', message: 'ECONNREFUSED redis://internal:6379' }));
    assert.equal(r503.status, 503);
    assert.equal(r503.body.errorCode, 'ADMIN_DB_UNAVAILABLE');
    assert.equal(r503.body.message, 'Service temporarily unavailable');

    const r400 = run(new BadRequestException({ errorCode: 'VALIDATION.DTO.FAILED', message: 'Please select a branch to update', validationErrors: { email: ['Must be valid email'] } }));
    assert.equal(r400.status, 400);
    assert.equal(r400.body.message, 'Please select a branch to update');
    assert.deepEqual(r400.body.validationErrors, [{ field: 'email', message: 'Must be valid email' }]);

    const r400Sql = run(new BadRequestException({ errorCode: 'VALIDATION.DTO.FAILED', message: 'SELECT id FROM public.users failed' }));
    assert.equal(r400Sql.body.message, 'Invalid request');
  });

  it('AdminCoreIdempotencyInterceptor enforces DELETE, includes canonical query string, and uses key-order independent hashes', async () => {
    const fingerprints: string[] = [];
    const ds = {
      isInitialized: true,
      query: async (sql: string, params: unknown[]) => {
        if (sql.includes('INSERT INTO public.idempotency_keys')) {
          fingerprints.push(String(params[5]));
          return [{ id: 'row-1' }];
        }
        return [];
      },
    } as unknown as DataSource;
    const interceptor = new AdminCoreIdempotencyInterceptor(ds);
    const call = async (method: string, url: string, body: unknown) => {
      const ctx = {
        switchToHttp: () => ({
          getRequest: () => ({ method, url, body, headers: { 'idempotency-key': IDEM_KEY }, tenantContext: { libraryId: LIB_ID, actorId: ACTOR_ID } }),
          getResponse: () => ({ statusCode: 200, setHeader: () => undefined, status: () => undefined }),
        }),
      } as unknown as ExecutionContext;
      return lastValueFrom(interceptor.intercept(ctx, { handle: () => of({ ok: true }) }));
    };

    await call('DELETE', '/api/v1/admin/shifts/1?branchId=' + BRANCH_A, { a: 1, b: 2 });
    await call('DELETE', '/api/v1/admin/shifts/1?branchId=' + BRANCH_A, { b: 2, a: 1 });
    await call('DELETE', '/api/v1/admin/shifts/1?branchId=' + BRANCH_B, { a: 1, b: 2 });
    await call('DELETE', '/api/v1/admin/shifts/1?branchId=' + BRANCH_A, { a: undefined, b: new Date('2026-01-01T00:00:00.000Z'), c: 12n });
    await call('DELETE', '/api/v1/admin/shifts/1?branchId=' + BRANCH_A, { a: null, b: new Date('2026-01-01T00:00:00.000Z'), c: 12n });
    assert.equal(fingerprints.length, 5);
    assert.equal(fingerprints[0], fingerprints[1]);
    assert.notEqual(fingerprints[0], fingerprints[2]);
    assert.notEqual(fingerprints[3], fingerprints[4]);
  });

  it('CoreFeatureEntitlementGuard checks ?branchId= for tenant-wide admins without letting branch-pinned JWTs escape', async () => {
    const seenBranches: Array<string | null | undefined> = [];
    const ent = {
      getPortalSnapshot: async (q: { branchId?: string | null }) => {
        seenBranches.push(q.branchId);
        return {
          subscriptionStatus: 'ACTIVE',
          decisions: { 'admin:accounting-seat-gap-report': { moduleId: 'admin:accounting-seat-gap-report', portal: 'ADMIN', allowed: q.branchId !== BRANCH_B, visibility: q.branchId === BRANCH_B ? 'HIDDEN' : 'VISIBLE', reason: 'OVERRIDE', upgradeAvailable: false } },
        };
      },
    } as unknown as CoreFeatureEntitlementService;
    const guard = new CoreFeatureEntitlementGuard(undefined, ent);
    const handler = () => undefined;
    Reflect.defineMetadata(REQUIRE_FEATURE_METADATA_KEY, 'admin:accounting-seat-gap-report', handler);
    const makeCtx = (jwtBranch: string | undefined, queryBranch: string) => ({
      getHandler: () => handler,
      getClass: () => class Dummy {},
      switchToHttp: () => ({
        getRequest: () => ({ tenantContext: { libraryId: LIB_ID, branchId: jwtBranch }, query: { branchId: queryBranch } }),
      }),
    }) as unknown as ExecutionContext;

    await assert.rejects(() => guard.canActivate(makeCtx(undefined, BRANCH_B)), ForbiddenException);
    assert.equal(await guard.canActivate(makeCtx(BRANCH_A, BRANCH_B)), true);
    assert.deepEqual(seenBranches, [BRANCH_B, BRANCH_A]);
  });

  it('AdminNavigationShellService unwraps TypeORM 1.1.3 tuples and scopes notifications to ADMIN target_roles', async () => {
    const sqls: string[] = [];
    const ds = {
      isInitialized: true,
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('UPDATE public.admin_notifications')) return [[{ id: 'n1' }, { id: 'n2' }], 2];
        if (sql.includes('COUNT(*)')) return [{ total: 22 }];
        return [];
      },
    } as unknown as DataSource;
    const svc = new AdminNavigationShellService(ds);
    const resAll = await svc.markAllNotificationsRead(LIB_ID);
    assert.equal(resAll.data.updatedCount, 2);
    const resList = await svc.listNotifications(LIB_ID);
    assert.equal(resList.meta?.total, 22);
    assert.ok(sqls.some((s) => s.includes('target_roles')));
    assert.ok(sqls.some((s) => s.includes('n.branch_id IS NULL')));
  });
});
