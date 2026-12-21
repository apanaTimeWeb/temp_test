// RESPONSIBILITY: Enterprise authorization tests covering compact JWTs, Redis/In-Memory cache hits, invalidation, session revocation, and multi-tenant isolation.

import { createHmac } from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';

import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { DataSource } from 'typeorm';

import { AdminCoreJwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { JwtAuthGuard as ManagerJwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { PublicAuthSignInService } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-services/public-auth-sign-in.service.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import {
  InMemoryAuthCacheAdapter,
  RedisAuthCacheAdapter,
  createCoreAuthCacheAdapter,
  type RedisCacheClient,
} from '@/core/authorization/services/core-auth-cache.port.js';
import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

const SECRET = 'enterprise-auth-test-secret';
const USER_ID = '11111111-1111-4111-8111-111111111111';
const SESSION_ID = '22222222-2222-4222-8222-222222222222';
const LIB_A = '33333333-3333-4333-8333-333333333333';
const LIB_B = '44444444-4444-4444-8444-444444444444';
const BRANCH_1 = '55555555-5555-4555-8555-555555555555';
const BRANCH_2 = '66666666-6666-4666-8666-666666666666';

function signCompactJwt(payload: Record<string, unknown>, secret = SECRET): string {
  const h = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', secret).update(`${h}.${p}`).digest('base64url');
  return `${h}.${p}.${sig}`;
}

function mockExecutionContext(token: string, headers: Record<string, string> = {}) {
  const req: Record<string, unknown> = {
    headers: { authorization: `Bearer ${token}`, ...headers },
    query: {},
    body: {},
  };
  const ctx = {
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
  return { ctx, req };
}

function createFakeAuthDb() {
  const state = {
    userStatus: 'ACTIVE',
    sessionStatus: 'ACTIVE',
    revokedAt: null as Date | null,
    expiresAt: new Date(Date.now() + 3600_000),
    roleName: 'superadmin',
    libraryId: null as string | null,
    branchId: null as string | null,
    permissions: ['superadmin.dashboard.overview.view', 'superadmin.users.roles.view'],
    queryCount: 0,
  };

  const query = async (sql: string, params: unknown[] = []) => {
    state.queryCount += 1;

    if (sql.includes('FROM public.users u') && sql.includes('INNER JOIN public.user_sessions s')) {
      const [uId, sId] = params as [string, string];
      if (uId !== USER_ID || sId !== SESSION_ID) return [];
      return [
        {
          user_status: state.userStatus,
          session_status: state.sessionStatus,
          revoked_at: state.revokedAt,
          expires_at: state.expiresAt,
        },
      ];
    }

    if (sql.includes('FROM public.libraries')) {
      const [libId] = params as [string];
      return libId === LIB_A || libId === LIB_B ? [{ id: libId }] : [];
    }

    if (sql.includes('FROM public.role_user_assignments rua') && !sql.includes('permission_role_assignments')) {
      const [uId, roleName, libId, branchId] = params as [string, string, string?, string?];
      if (uId !== USER_ID || roleName.toLowerCase() !== state.roleName.toLowerCase()) return [];
      if (state.libraryId === null) {
        return libId ? [] : [{ role_id: 'role-platform' }];
      }
      if (!libId || libId.toLowerCase() !== state.libraryId.toLowerCase()) return [];
      if (branchId && state.branchId && branchId.toLowerCase() !== state.branchId.toLowerCase()) return [];
      return [{ library_id: state.libraryId, branch_id: state.branchId }];
    }

    if (sql.includes('INNER JOIN public.permission_role_assignments pa')) {
      return state.permissions.map((permission_key) => ({ permission_key }));
    }

    return [];
  };

  const dataSource = {
    isInitialized: true,
    query,
  } as unknown as DataSource;

  return { state, dataSource };
}

test('PublicAuthSignInService issues compact JWT without embedding permissions array', async () => {
  const passwordHash = PublicAuthSignInService.hashPassword('Owner@1234');
  const query = async (sql: string) => {
    if (sql.includes('FROM public.users')) {
      return [{ id: USER_ID, email: 'owner@smartlibrary.com', display_name: 'Owner', password_hash: passwordHash, status: 'ACTIVE' }];
    }
    if (sql.includes('COUNT(*)::int AS failed_count')) return [{ failed_count: 0 }];
    if (sql.includes('FROM public.role_user_assignments') && !sql.includes('permission_role_assignments')) {
      return [{ role_name: 'superadmin' }];
    }
    if (sql.includes('INNER JOIN public.permission_role_assignments')) {
      return Array.from({ length: 180 }, (_, idx) => ({ permission_key: `superadmin.mod${idx}.view` }));
    }
    return [];
  };

  const dataSource = {
    isInitialized: true,
    manager: { query },
    transaction: async <T>(fn: (m: { query: typeof query }) => Promise<T>) => fn({ query }),
  } as unknown as DataSource;

  const cache = new InMemoryAuthCacheAdapter();
  const authContext = new CoreAuthorizationContextService(dataSource, cache);
  const service = new PublicAuthSignInService(dataSource, undefined, undefined, undefined, undefined, authContext);

  const res = await service.login({ email: 'owner@smartlibrary.com', password: 'Owner@1234', role: 'superadmin' });
  const payload = JSON.parse(Buffer.from(res.data.accessToken.split('.')[1], 'base64url').toString('utf8')) as Record<string, unknown>;

  assert.equal('permissions' in payload, false, 'JWT must stay compact and omit permissions array');
  assert.ok(res.data.accessToken.length < 1024, 'Compact JWT should be well under 1 KB');

  // Verify login warmed the cache with all 180 permissions
  const cachedPerms = await cache.getJson<{ permissions: string[] }>(`perms:${USER_ID}:superadmin:platform:all`);
  assert.equal(cachedPerms?.permissions.length, 180);
});

test('SuperadminJwtAuthGuard resolves permissions from cache/PostgreSQL and invalidates on revocation & role update', async () => {
  const { state, dataSource } = createFakeAuthDb();
  const cache = new InMemoryAuthCacheAdapter();
  const authContext = new CoreAuthorizationContextService(dataSource, cache);
  const guard = new SuperadminJwtAuthGuard({ get: (k: string) => (k === 'JWT_SECRET' ? SECRET : undefined) } as unknown as ConfigService, authContext);

  const compactJwt = signCompactJwt({
    sub: USER_ID,
    sid: SESSION_ID,
    role: 'SUPERADMIN',
    roles: ['SUPERADMIN'],
    exp: Math.floor(Date.now() / 1000) + 3600,
  });

  // First request hits DB and populates cache
  const req1 = mockExecutionContext(compactJwt);
  assert.equal(await guard.canActivate(req1.ctx), true);
  assert.deepEqual(req1.req.user && (req1.req.user as { permissions: string[] }).permissions, [
    'superadmin.dashboard.overview.view',
    'superadmin.users.roles.view',
  ]);
  const queriesAfterFirst = state.queryCount;
  assert.ok(queriesAfterFirst >= 3);

  // Second request hits cache (zero extra DB queries)
  const req2 = mockExecutionContext(compactJwt);
  assert.equal(await guard.canActivate(req2.ctx), true);
  assert.equal(state.queryCount, queriesAfterFirst);

  // Role permission change + cache invalidation forces fresh PostgreSQL read
  state.permissions = ['superadmin.dashboard.overview.view'];
  await authContext.invalidateAllPermissions();

  const req3 = mockExecutionContext(compactJwt);
  assert.equal(await guard.canActivate(req3.ctx), true);
  assert.deepEqual((req3.req.user as { permissions: string[] }).permissions, ['superadmin.dashboard.overview.view']);

  // Session revocation + cache invalidation immediately blocks access
  state.revokedAt = new Date();
  state.sessionStatus = 'REVOKED';
  await authContext.invalidateSession(USER_ID, SESSION_ID);

  await assert.rejects(
    () => guard.canActivate(mockExecutionContext(compactJwt).ctx),
    (err: unknown) => err instanceof UnauthorizedException,
  );
});

test('Admin and Manager guards enforce multi-tenant library & branch isolation against authoritative PostgreSQL', async () => {
  const { state, dataSource } = createFakeAuthDb();
  state.roleName = 'manager';
  state.libraryId = LIB_A;
  state.branchId = BRANCH_1;
  state.permissions = ['manager.dashboard.view'];

  const cache = new InMemoryAuthCacheAdapter();
  const authContext = new CoreAuthorizationContextService(dataSource, cache);
  const managerGuard = new ManagerJwtAuthGuard({ get: (k: string) => (k === 'JWT_SECRET' ? SECRET : undefined) } as unknown as ConfigService, authContext);
  const adminGuard = new AdminCoreJwtAuthGuard({ get: (k: string) => (k === 'JWT_SECRET' ? SECRET : undefined) } as unknown as ConfigService, dataSource, authContext);

  // Manager assigned to LIB_A + BRANCH_1 succeeds for LIB_A + BRANCH_1
  const validManagerToken = signCompactJwt({
    sub: USER_ID,
    sid: SESSION_ID,
    role: 'MANAGER',
    roles: ['MANAGER'],
    libraryId: LIB_A,
    branchId: BRANCH_1,
    exp: Math.floor(Date.now() / 1000) + 3600,
  });
  const okCtx = mockExecutionContext(validManagerToken);
  assert.equal(await managerGuard.canActivate(okCtx.ctx), true);
  assert.deepEqual((okCtx.req.user as { permissions: string[] }).permissions, ['manager.dashboard.view']);

  // Cross-library token (LIB_B) rejected by PostgreSQL tenant ownership check
  const crossLibToken = signCompactJwt({
    sub: USER_ID,
    sid: SESSION_ID,
    role: 'MANAGER',
    roles: ['MANAGER'],
    libraryId: LIB_B,
    branchId: BRANCH_1,
    exp: Math.floor(Date.now() / 1000) + 3600,
  });
  await assert.rejects(
    () => managerGuard.canActivate(mockExecutionContext(crossLibToken).ctx),
    (err: unknown) => err instanceof ForbiddenException,
  );

  // Cross-branch token (BRANCH_2) rejected by PostgreSQL branch ownership check
  const crossBranchToken = signCompactJwt({
    sub: USER_ID,
    sid: SESSION_ID,
    role: 'MANAGER',
    roles: ['MANAGER'],
    libraryId: LIB_A,
    branchId: BRANCH_2,
    exp: Math.floor(Date.now() / 1000) + 3600,
  });
  await assert.rejects(
    () => managerGuard.canActivate(mockExecutionContext(crossBranchToken).ctx),
    (err: unknown) => err instanceof ForbiddenException,
  );

  // Admin role mismatch rejected
  const adminToken = signCompactJwt({
    sub: USER_ID,
    sid: SESSION_ID,
    role: 'ADMIN',
    roles: ['ADMIN'],
    libraryId: LIB_A,
    exp: Math.floor(Date.now() / 1000) + 3600,
  });
  await assert.rejects(
    () => adminGuard.canActivate(mockExecutionContext(adminToken).ctx),
    (err: unknown) => err instanceof ForbiddenException,
  );
});

test('createCoreAuthCacheAdapter selects Redis when ready and InMemory fallback locally, and fails closed without DB', async () => {
  const localAdapter = createCoreAuthCacheAdapter(null);
  assert.equal(localAdapter.isDistributed, false);

  const backing = new Map<string, string>();
  const fakeRedis: RedisCacheClient = {
    status: 'ready',
    async get(k) {
      return backing.get(k) ?? null;
    },
    async set(k, v) {
      backing.set(k, v);
      return 'OK';
    },
    async del(...keys) {
      let count = 0;
      for (const k of keys) {
        if (backing.delete(k)) count += 1;
      }
      return count;
    },
    async scan(_cursor, _matchFlag, pattern) {
      const prefix = pattern.replace(/\*$/, '');
      return ['0', Array.from(backing.keys()).filter((k) => k.startsWith(prefix))];
    },
  };

  const redisAdapter = createCoreAuthCacheAdapter(fakeRedis, 'test:auth');
  assert.equal(redisAdapter.isDistributed, true);
  assert.ok(redisAdapter instanceof RedisAuthCacheAdapter);

  await redisAdapter.setJson('perms:u1:superadmin', { permissions: ['a'] }, 60);
  assert.deepEqual(await redisAdapter.getJson('perms:u1:superadmin'), { permissions: ['a'] });
  await redisAdapter.delByPrefix('perms:');
  assert.equal(await redisAdapter.getJson('perms:u1:superadmin'), null);

  // Fail closed when DataSource is uninitialized
  const noDbContext = new CoreAuthorizationContextService(undefined, localAdapter);
  await assert.rejects(
    () => noDbContext.authorizeRequest({ actorId: USER_ID, sessionId: SESSION_ID, role: 'SUPERADMIN' }),
    (err: unknown) => err instanceof UnauthorizedException,
  );
  // Reject unsafe role keys containing ':' or spaces to prevent cache-key collisions
  await assert.rejects(
    () => noDbContext.authorizeRequest({ actorId: USER_ID, sessionId: SESSION_ID, role: 'admin:superadmin' }),
    (err: unknown) => err instanceof ForbiddenException,
  );
  // Expired session must NOT be warmed into cache
  const freshCache = new InMemoryAuthCacheAdapter();
  const warmCtx = new CoreAuthorizationContextService(undefined, freshCache);
  await warmCtx.warmAfterLogin({
    actorId: USER_ID,
    sessionId: SESSION_ID,
    role: 'ADMIN',
    expiresAtMs: Date.now() - 1000,
    libraryId: LIB_A,
    permissions: ['admin.dashboard.view'],
  });
  assert.equal(await freshCache.getJson(`session:${USER_ID}:${SESSION_ID}`), null);
});

test('tenant permission query strictly isolates library_id and branch_ref_id (no NULL platform grant leak)', async () => {
  const capturedSql: string[] = [];
  const ds = {
    isInitialized: true,
    query: async (sql: string) => {
      capturedSql.push(sql);
      if (sql.includes('FROM public.users u')) {
        return [{ user_status: 'ACTIVE', session_status: 'ACTIVE', revoked_at: null, expires_at: new Date(Date.now() + 3600_000) }];
      }
      if (sql.includes('FROM public.libraries')) return [{ id: LIB_A }];
      if (sql.includes('FROM public.role_user_assignments rua') && !sql.includes('permission_role_assignments')) {
        return [{ library_id: LIB_A, branch_id: BRANCH_1 }];
      }
      if (sql.includes('INNER JOIN public.permission_role_assignments pa')) {
        return [{ permission_key: 'manager.dashboard.view' }];
      }
      return [];
    },
  } as unknown as DataSource;

  const ctx = new CoreAuthorizationContextService(ds, new InMemoryAuthCacheAdapter());
  const out = await ctx.authorizeRequest({ actorId: USER_ID, sessionId: SESSION_ID, role: 'MANAGER', libraryId: LIB_A, branchId: BRANCH_1 });
  assert.deepEqual(out.permissions, ['manager.dashboard.view']);
  const permSql = capturedSql.find((s) => s.includes('INNER JOIN public.permission_role_assignments pa')) ?? '';
  assert.ok(!permSql.includes('OR rua.library_id IS NULL'), 'tenant permission query must not include platform NULL grants');
  assert.match(permSql, /rua\.library_id = \$3::uuid/);
  assert.match(permSql, /rua\.branch_ref_id = \$4::uuid/);
});
