// RESPONSIBILITY: Executable unit tests verifying branches-overview PostgreSQL queries, canonical events, LIKE escaping, sorting, error mapping, DTO safety, and interceptors.
// FLOW: Test runner -> SuperadminBranchesOverviewRuntimeRepository, SearchRepository, DTOs, Controllers & Services

import assert from 'node:assert/strict';
import test from 'node:test';

import { INTERCEPTORS_METADATA } from '@nestjs/common/constants.js';
import { ForbiddenException } from '@nestjs/common';
import type { DataSource } from 'typeorm';

import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { SUPERADMIN_BRANCHES_OVERVIEW_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-events.constants.js';
import { SuperadminBranchesOverviewCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-controllers/superadmin-branches-overview-command.controller.js';
import { SuperadminBranchesOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-controllers/superadmin-branches-overview-query.controller.js';
import { BranchCloseRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-branch-close-request.dto.js';
import { BranchCreateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-branch-create-request.dto.js';
import { BranchUpdateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-branch-update-request.dto.js';
import { SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import { SuperadminBranchesOverviewRuntimeRepository } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-runtime.repository.js';
import { SuperadminBranchesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-search.repository.js';
import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';
import { SuperadminBranchesOverviewBranchDirectoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-directory-query.service.js';

test('listBranches joins libraries, escapes LIKE wildcards, honors allowlisted sorting, and reads audit logs', async () => {
  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  const ds = {
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      captured.push({ sql, params });
      if (sql.trimStart().startsWith('SELECT COUNT(*)')) return [{ total: 1 }];
      if (sql.includes('FROM public.audit_logs')) {
        return [{ id: 'aud-1', actor_role: 'SUPERADMIN', action: 'EDIT', target_id: '00000000-0000-4000-8000-000000000010', new_value: { branchCode: 'BR-01', branchName: 'North', details: 'Capacity increased' }, created_at: '2026-12-15T10:00:00.000Z' }];
      }
      return [{ id: '00000000-0000-4000-8000-000000000010', library_id: '00000000-0000-4000-8000-000000000001', library_name: 'Takshila Central Library', code: 'BR-01', name: 'North Reading Room', city: 'Jaipur', state: 'Rajasthan', address: 'MI Road', postal_code: '302001', capacity: 150, shifts_count: 2, email: null, phone: null, status: 'active', allowed_modules: { seats: true }, revision: 1 }];
    },
  } as unknown as DataSource;

  const repo = new SuperadminBranchesOverviewRuntimeRepository(ds);
  const page = await repo.listBranches({ page: 1, limit: 100, search: '50%_\\x', sortBy: 'name', sortOrder: 'ASC' });
  assert.equal(page.items.length, 1);
  assert.equal(page.items[0].libraryName, 'Takshila Central Library');
  assert.equal(page.items[0].pinCode, '302001');
  assert.equal(page.items[0].managerEmail, '');
  assert.equal(page.items[0].managerPhone, '');
  assert.ok(captured[0].sql.includes('INNER JOIN public.libraries'));
  assert.match(captured[0].sql, /ESCAPE '\\'/);
  assert.match(captured[0].sql, /ORDER BY b\.name ASC, b\.id ASC/);
  assert.equal(captured[0].params?.[0], '%50\\%\\_\\\\x%');

  const auth = new SuperadminBranchesOverviewAuthorizationService();
  const queryService = new SuperadminBranchesOverviewBranchDirectoryQueryService(auth, repo);
  const actor = { actorId: 'a1', sessionId: 's1', requestId: 'r1', expiresAtMs: Date.now() + 60_000 };
  const logs = await queryService.listAuditLogs(actor, '00000000-0000-4000-8000-000000000010');
  assert.equal(logs.data.length, 1);
  assert.equal(logs.data[0].details, 'Capacity increased');
  const auditQuery = captured.find((c) => c.sql.includes('FROM public.audit_logs'));
  assert.ok(auditQuery);
  assert.match(auditQuery.sql, /WHERE resource_type = 'branch' AND resource_id = \$1/);
});

test('updateBranch transactionally persists branch update, audit_logs, and canonical outbox_events', async () => {
  const executed: Array<{ sql: string; params?: unknown[] }> = [];
  const manager = {
    query: async (sql: string, params?: unknown[]) => {
      executed.push({ sql, params });
      if (sql.includes('UPDATE public.branches')) {
        return [{ id: '00000000-0000-4000-8000-000000000010', library_id: '00000000-0000-4000-8000-000000000001', code: 'BR-01', name: 'Updated Name', city: 'Jaipur', address: 'MI Road', capacity: 200, shifts_count: 1, email: '', phone: '', status: 'active', allowed_modules: { seats: true }, revision: 2 }];
      }
      if (sql.includes('FROM public.users')) return [{ id: '11111111-1111-4111-8111-111111111111' }];
      return [];
    },
  };
  const ds = { isInitialized: true, transaction: async <T>(fn: (m: typeof manager) => Promise<T>) => fn(manager) } as unknown as DataSource;

  const repo = new SuperadminBranchesOverviewRuntimeRepository(ds);
  const updated = await repo.updateBranch('11111111-1111-4111-8111-111111111111', '00000000-0000-4000-8000-000000000010', { name: 'Updated Name', capacity: 200, allowedModules: ['seats'] });

  assert.equal(updated.name, 'Updated Name');
  const updateQ = executed.find((e) => e.sql.includes('UPDATE public.branches'));
  assert.equal(updateQ?.params?.[8], '{"seats":true}');
  const auditInsert = executed.find((e) => e.sql.includes('INSERT INTO public.audit_logs'));
  assert.ok(auditInsert);
  assert.match(auditInsert.sql, /operation,\s*occurred_at,\s*outcome,\s*resource_type,\s*resource_id,\s*request_id/);
  const outboxInsert = executed.find((e) => e.sql.includes('INSERT INTO public.outbox_events'));
  assert.ok(outboxInsert);
  assert.equal(outboxInsert.params?.[1], SUPERADMIN_BRANCHES_OVERVIEW_EVENTS.BRANCH_UPDATED);
});

test('runtime repository maps 23505 to 409, blocks already-closed re-close, and sanitizes DB errors', async () => {
  const dupDs = {
    isInitialized: true,
    transaction: async <T>(fn: (m: { query: () => Promise<never> }) => Promise<T>) =>
      fn({ query: async () => { throw Object.assign(new Error('secret duplicate detail'), { code: '23505' }); } }),
  } as unknown as DataSource;
  const dupRepo = new SuperadminBranchesOverviewRuntimeRepository(dupDs);
  await assert.rejects(
    () => dupRepo.createBranch('a1', 'k1', { name: 'Test', code: 'BR-01', libraryId: '00000000-0000-4000-8000-000000000001', city: 'Jaipur', address: 'MI Road', capacity: 50, shifts: 2, managerName: 'Mgr', managerPhone: '9876543210', managerEmail: 'm@example.com', openingDate: '2026-12-01', workingHours: '08:00-20:00', status: 'active', allowedModules: ['seats'] }),
    (err: unknown) => err instanceof SuperadminBranchesOverviewException && err.getStatus() === 409 && err.errorCode === 'BRANCHES.CODE.ALREADY_EXISTS',
  );

  const alreadyClosedDs = {
    isInitialized: true,
    transaction: async <T>(fn: (m: { query: (sql: string) => Promise<unknown[]> }) => Promise<T>) =>
      fn({ query: async (sql: string) => (sql.includes('FOR UPDATE') ? [{ library_id: '00000000-0000-4000-8000-000000000001', status: 'closed' }] : []) }),
  } as unknown as DataSource;
  const closedRepo = new SuperadminBranchesOverviewRuntimeRepository(alreadyClosedDs);
  await assert.rejects(
    () => closedRepo.closeBranch('a1', 'k1', { branchId: '00000000-0000-4000-8000-000000000010', closureNotes: 'Already closed branch' }),
    (err: unknown) => err instanceof SuperadminBranchesOverviewException && err.getStatus() === 409 && err.errorCode === 'BRANCHES.BRANCH.ALREADY_CLOSED',
  );

  const searchFailRepo = new SuperadminBranchesOverviewSearchRepository({
    isInitialized: true,
    query: async () => { throw new Error('SECRET_SQL password=xyz'); },
  } as unknown as DataSource);
  await assert.rejects(
    () => searchFailRepo.listLibraryLookup(),
    (err: unknown) => err instanceof SuperadminBranchesOverviewException && !err.message.includes('SECRET_SQL'),
  );
});

test('DTO schemas reject negative closure dues and invalid calendar openingDate; controllers bind response interceptor', () => {
  assert.equal(BranchCloseRequestSchema.safeParse({ branchId: '00000000-0000-4000-8000-000000000010', outstandingBooks: -1, memberDuesMinor: 0, closureNotes: 'Negative test' }).success, false);
  assert.equal(BranchCreateRequestSchema.safeParse({ name: 'Central Branch', code: 'BR-01', libraryId: '00000000-0000-4000-8000-000000000001', city: 'Jaipur', address: 'MI Road Jaipur', capacity: 100, shifts: 2, managerName: 'Mgr Name', managerPhone: '9876543210', managerEmail: 'mgr@example.com', openingDate: '2027-02-29', workingHours: '08:00-20:00' }).success, false);
  assert.equal(BranchCreateRequestSchema.safeParse({ name: 'Central Branch', code: 'BR-01', libraryId: '00000000-0000-4000-8000-000000000001', city: 'Jaipur', address: 'MI Road Jaipur', capacity: 100, shifts: 2, managerName: 'Mgr Name', managerPhone: '9876543210', managerEmail: 'mgr@example.com', openingDate: '2028-02-29', workingHours: '08:00-20:00' }).success, true);

  for (const ctrl of [SuperadminBranchesOverviewCommandController, SuperadminBranchesOverviewQueryController]) {
    const interceptors = Reflect.getMetadata(INTERCEPTORS_METADATA, ctrl) as unknown[];
    assert.ok(Array.isArray(interceptors) && interceptors.includes(SuperadminResponseInterceptor));
  }
});

test('Phase 1: BranchCreateRequestSchema allows omitted/blank code and runtime auto-generates unique BR-CITY-HEX', async () => {
  const parsed = BranchCreateRequestSchema.safeParse({
    name: 'Central Branch',
    code: '   ',
    libraryId: '00000000-0000-4000-8000-000000000001',
    city: 'Patna',
    address: 'Boring Road Patna',
    capacity: 120,
    shifts: 2,
    managerName: 'Mgr Name',
    managerPhone: '9876543210',
    managerEmail: 'mgr@example.com',
    openingDate: '2026-12-23',
    workingHours: '06:00 AM - 10:00 PM',
  });
  assert.equal(parsed.success, true);
  if (parsed.success) assert.equal(parsed.data.code, undefined);

  let insertedCode = '';
  const ds = {
    isInitialized: true,
    transaction: async <T>(fn: (m: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<T>) =>
      fn({
        query: async (sql: string, params: unknown[] = []) => {
          if (sql.includes('pg_advisory_xact_lock')) return [];
          if (sql.includes('FROM public.branches WHERE UPPER(btrim(code))')) return [];
          if (sql.includes('INSERT INTO public.branches')) {
            insertedCode = String(params[2]);
            return [{ id: '00000000-0000-4000-8000-000000000099', library_id: String(params[1]), code: insertedCode, name: String(params[3]), city: String(params[4]), address: String(params[6]), capacity: 120, shifts_count: 2, email: 'mgr@example.com', phone: '9876543210', status: 'active', allowed_modules: { seats: true }, revision: 0 }];
          }
          if (sql.includes('FROM public.users')) return [];
          return [];
        },
      }),
  } as unknown as DataSource;

  const created = await new SuperadminBranchesOverviewRuntimeRepository(ds).createBranch('a1', 'k1', {
    ...(parsed.success ? parsed.data : {}),
  });
  assert.match(created.code, /^BR-PAT-[0-9A-F]{4}$/);
  assert.equal(created.code, insertedCode);
});

test('BranchUpdateRequestSchema normalizes cleared optional contact/address fields to null and SQL uses explicit presence flags', async () => {
  const parsed = BranchUpdateRequestSchema.safeParse({
    name: 'Central Branch',
    phone: '   ',
    email: '',
    pinCode: '',
    address: '',
  });
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.phone, null);
    assert.equal(parsed.data.email, null);
    assert.equal(parsed.data.pinCode, null);
    assert.equal(parsed.data.address, null);
  }
  assert.equal(BranchUpdateRequestSchema.safeParse({ email: 'not-an-email' }).success, false);

  const executed: Array<{ sql: string; params?: unknown[] }> = [];
  const manager = {
    query: async (sql: string, params?: unknown[]) => {
      executed.push({ sql, params });
      if (sql.includes('UPDATE public.branches')) {
        return [{ id: '00000000-0000-4000-8000-000000000010', library_id: '00000000-0000-4000-8000-000000000001', code: 'BR-01', name: 'Central Branch', city: 'Jaipur', address: '', capacity: 200, shifts_count: 1, email: null, phone: null, status: 'active', allowed_modules: { seats: true }, revision: 2 }];
      }
      if (sql.includes('FROM public.users')) return [{ id: '11111111-1111-4111-8111-111111111111' }];
      return [];
    },
  };
  const ds = { isInitialized: true, transaction: async <T>(fn: (m: typeof manager) => Promise<T>) => fn(manager) } as unknown as DataSource;
  await new SuperadminBranchesOverviewRuntimeRepository(ds).updateBranch(
    '11111111-1111-4111-8111-111111111111',
    '00000000-0000-4000-8000-000000000010',
    { name: 'Central Branch', phone: null, email: null },
  );
  const updateQ = executed.find((e) => e.sql.includes('UPDATE public.branches'));
  assert.ok(updateQ);
  assert.deepEqual(updateQ.params?.slice(13, 17), [false, false, true, true]);
  assert.equal(updateQ.params?.[10], null);
  assert.equal(updateQ.params?.[11], null);
});

test('updateBranchStatus blocks already-closed re-close and stale expectedRevision with 409', async () => {
  const closedDs = {
    isInitialized: true,
    transaction: async <T>(fn: (m: { query: (sql: string) => Promise<unknown[]> }) => Promise<T>) =>
      fn({ query: async () => [{ library_id: '00000000-0000-4000-8000-000000000001', status: 'closed', revision: 3 }] }),
  } as unknown as DataSource;
  const repo = new SuperadminBranchesOverviewRuntimeRepository(closedDs);
  await assert.rejects(
    () => repo.updateBranchStatus('a1', '00000000-0000-4000-8000-000000000010', 'closed', 'Duplicate close'),
    (err: unknown) => err instanceof SuperadminBranchesOverviewException && err.getStatus() === 409 && err.errorCode === 'BRANCHES.BRANCH.ALREADY_CLOSED',
  );
  await assert.rejects(
    () => repo.updateBranchStatus('a1', '00000000-0000-4000-8000-000000000010', 'active', 'Stale restore', 1),
    (err: unknown) => err instanceof SuperadminBranchesOverviewException && err.getStatus() === 409 && err.errorCode === 'BRANCHES.BRANCH.REVISION_MISMATCH',
  );
  await assert.rejects(
    () => repo.updateBranch('a1', '00000000-0000-4000-8000-000000000010', { name: 'Stale edit', expectedRevision: 1 }),
    (err: unknown) => err instanceof SuperadminBranchesOverviewException && err.getStatus() === 409 && err.errorCode === 'BRANCHES.BRANCH.REVISION_MISMATCH',
  );
});

test('createBranch preserves HttpException status and errorCode from CoreQuotaPolicyService instead of masking as 500', async () => {
  const ds = {
    isInitialized: true,
    transaction: async <T>(fn: (m: { query: () => Promise<unknown[]> }) => Promise<T>) =>
      fn({ query: async () => [] }),
  } as unknown as DataSource;
  const quotaPolicy = {
    assertCanCreate: async () => {
      throw new ForbiddenException({ errorCode: 'QUOTA.LIMIT.EXCEEDED', message: 'Branch quota exceeded.' });
    },
  };
  const repo = new SuperadminBranchesOverviewRuntimeRepository(ds, quotaPolicy as never);
  await assert.rejects(
    () =>
      repo.createBranch('a1', 'k1', {
        name: 'Third Branch',
        libraryId: '00000000-0000-4000-8000-000000000001',
        city: 'Patna',
        address: 'Boring Road Patna',
        openingDate: '2026-12-01',
        workingHours: '06:00 AM - 10:00 PM',
        status: 'active',
        allowedModules: ['seats'],
      }),
    (err: unknown) =>
      err instanceof SuperadminBranchesOverviewException &&
      err.getStatus() === 403 &&
      err.errorCode === 'QUOTA.LIMIT.EXCEEDED',
  );
});
