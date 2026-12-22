// RESPONSIBILITY: Expanded unit tests for usage-quota-requests (use cases, atomic CAS UPDATE, escaping, SQL KPI pushdown, DTO validation, Rule 50 events, RAG hygiene, and error mapping).

import assert from 'node:assert/strict';
import 'reflect-metadata';
import test from 'node:test';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_USAGE_QUOTA_REQUESTS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import {
  SuperadminUsageQuotaRequestsQuotaRequestApproveRequestDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-dto/superadmin-usage-quota-requests-quota-request-approve-request.dto.js';
import {
  SuperadminUsageQuotaRequestsListQueryDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-dto/superadmin-usage-quota-requests-quota-request-list-response.dto.js';
import {
  SuperadminUsageQuotaRequestsQuotaRequestRejectRequestDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-dto/superadmin-usage-quota-requests-quota-request-reject-request.dto.js';
import {
  SuperadminUsageQuotaRequestsConflictException,
  SuperadminUsageQuotaRequestsForbiddenException,
  SuperadminUsageQuotaRequestsInternalException,
  SuperadminUsageQuotaRequestsNotFoundException,
  SuperadminUsageQuotaRequestsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-exceptions/superadmin-usage-quota-requests-exceptions.js';
import { SuperadminUsageQuotaRequestsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-rag.mapper.js';
import { SuperadminUsageQuotaRequestsResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-response.mapper.js';
import {
  buildQuotaListWhereClause,
  escapeQuotaLikePattern,
  mapQuotaRequestsPgError,
  normalizeAuditMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-repositories/superadmin-usage-quota-requests-search.helpers.js';
import { SuperadminUsageQuotaRequestsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-repositories/superadmin-usage-quota-requests-search.repository.js';
import { createUsageQuotaRequestsHarness } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-tests/harness/usage-quota-requests.harness.js';

test('usage-quota-requests lists pending, approves & rejects with KPI updates and conflict guard', async () => {
  const { orchestrator, actor } = createUsageQuotaRequestsHarness();

  const approved = await orchestrator.approve(actor, {
    requestId: 'qr-001',
    approvedLimit: 800,
    addonFeeMonthlyInr: 499,
    reviewNotes: 'Approved with addon fee',
  });
  assert.equal(approved.status, 'APPROVED');
  assert.equal(approved.addonFeeMonthlyInr, 499);

  await assert.rejects(
    async () =>
      orchestrator.approve(actor, {
        requestId: 'qr-001',
        approvedLimit: 900,
        addonFeeMonthlyInr: 599,
      }),
    /ALREADY_REVIEWED/,
  );

  const rejected = await orchestrator.reject(actor, {
    requestId: 'qr-002',
    rejectionReason: 'Requires Enterprise plan upgrade first.',
  });
  assert.equal(rejected.status, 'REJECTED');

  const kpis = await orchestrator.kpis(actor);
  assert.equal(kpis.pendingCount, 0);
  assert.equal(kpis.approvedCount, 1);
  assert.equal(kpis.rejectedCount, 1);
  assert.equal(kpis.totalAddonMrrInr, 499);
});

test('usage-quota-requests safe Zod codes & invalid format guard', async () => {
  const { orchestrator, actor } = createUsageQuotaRequestsHarness();
  await assert.rejects(
    () => orchestrator.approve(actor, { requestId: '', approvedLimit: -1 }),
    (err: unknown) =>
      err instanceof SuperadminUsageQuotaRequestsValidationException &&
      err.message.startsWith('USAGE.QUOTA_REQUESTS.VALIDATION_FAILED:') &&
      !err.message.includes('{'),
  );
  await assert.rejects(
    () => orchestrator.reject(actor, { requestId: 'qr-001', rejectionReason: 'no' }),
    (err: unknown) =>
      err instanceof SuperadminUsageQuotaRequestsValidationException &&
      err.message.includes('rejectionReason'),
  );
  await assert.rejects(
    () => orchestrator.list(actor, { format: 'xml' as 'json' }),
    (err: unknown) =>
      err instanceof SuperadminUsageQuotaRequestsValidationException &&
      err.message === 'USAGE.QUOTA_REQUESTS.INVALID_FORMAT',
  );
});

test('usage-quota-requests repository fails closed when DataSource is unavailable', async () => {
  const repo = new SuperadminUsageQuotaRequestsSearchRepository(undefined);
  await assert.rejects(() => repo.allAsync(), (err: unknown) => err instanceof SuperadminUsageQuotaRequestsInternalException);
  await assert.rejects(() => repo.findByIdAsync('qr-001'), (err: unknown) => err instanceof SuperadminUsageQuotaRequestsInternalException);
  await assert.rejects(() => repo.getKpisAsync(), (err: unknown) => err instanceof SuperadminUsageQuotaRequestsInternalException);
});

test('usage-quota-requests repository hides raw SQL error message and maps 22P02', async () => {
  const secretMsg = 'relation "secret_table" missing';
  const failingDs = {
    isInitialized: true,
    query: async () => {
      throw new Error(secretMsg);
    },
  } as unknown as DataSource;
  const repo = new SuperadminUsageQuotaRequestsSearchRepository(failingDs);
  await assert.rejects(
    () => repo.listAsync('PENDING'),
    (err: unknown) =>
      err instanceof SuperadminUsageQuotaRequestsInternalException &&
      err.message === 'USAGE.QUOTA_REQUESTS.QUERY_FAILED' &&
      !err.message.includes('secret_table'),
  );
  assert.throws(
    () => mapQuotaRequestsPgError({ code: '22P02' }, 'USAGE.QUOTA_REQUESTS.QUERY_FAILED'),
    (err: unknown) => err instanceof SuperadminUsageQuotaRequestsValidationException,
  );
  assert.throws(
    () => mapQuotaRequestsPgError({ code: '23505' }, 'USAGE.QUOTA_REQUESTS.PERSIST_FAILED'),
    (err: unknown) => err instanceof SuperadminUsageQuotaRequestsConflictException,
  );
});

test('usage-quota-requests LIKE escaping, audit role fail-closed, and deterministic saveAsync UPDATE + Rule 50 outbox', async () => {
  assert.equal(escapeQuotaLikePattern('100%_a\\b'), '100\\%\\_a\\\\b');
  const where = buildQuotaListWhereClause({ status: 'pending', resourceType: 'branch', search: '50%_off' });
  assert.ok(where.whereClause.includes("ESCAPE '\\'"));
  assert.equal(where.params[2], '%50\\%\\_off%');
  assert.throws(
    () => normalizeAuditMeta({ actorId: 'a', roleId: '  ', permissions: [] }),
    (err: unknown) => err instanceof SuperadminUsageQuotaRequestsForbiddenException,
  );

  const queries: Array<{ sql: string; params?: unknown[] }> = [];
  const fakeTx = {
    query: async (sql: string, params?: unknown[]) => {
      queries.push({ sql, params });
      if (sql.startsWith('UPDATE ')) return [{ id: 'qr-001' }];
      if (sql.includes('FROM public.users')) return [];
      return [];
    },
  };
  const ds = {
    isInitialized: true,
    transaction: async (cb: (tx: typeof fakeTx) => Promise<void>) => cb(fakeTx),
  } as unknown as DataSource;
  const repo = new SuperadminUsageQuotaRequestsSearchRepository(ds);
  await repo.saveAsync(
    {
      id: 'qr-001',
      libraryId: '20000000-0000-4000-8000-000000000002',
      libraryName: 'Nalanda',
      resourceType: 'MEMBER',
      currentLimit: 100,
      requestedLimit: 200,
      approvedLimit: 200,
      addonFeeMonthlyInr: 499,
      status: 'APPROVED',
      requestedAt: '2026-06-12T08:00:00.000Z',
    },
    'APPROVE_QUOTA_REQUEST',
    { actorId: 'actor-1', roleId: 'SUPERADMIN', permissions: [] },
  );
  assert.ok(queries[0].sql.includes("deleted_at IS NULL AND UPPER(status) = 'PENDING'"));
  assert.ok(queries[1].sql.includes('$5::text'));
  assert.ok(queries[2].sql.includes('$3::text'));
  assert.equal(queries[2].params?.[2], SUPERADMIN_USAGE_QUOTA_REQUESTS_EVENTS.APPROVED);

  const conflictDs = {
    isInitialized: true,
    transaction: async (cb: (tx: { query: (sql: string) => Promise<unknown> }) => Promise<void>) =>
      cb({
        query: async (sql: string) => (sql.startsWith('UPDATE ') ? [] : [{ status: 'APPROVED' }]),
      }),
  } as unknown as DataSource;
  await assert.rejects(
    () =>
      new SuperadminUsageQuotaRequestsSearchRepository(conflictDs).saveAsync(
        {
          id: 'qr-001',
          libraryId: '20000000-0000-4000-8000-000000000002',
          libraryName: 'Nalanda',
          resourceType: 'MEMBER',
          currentLimit: 100,
          requestedLimit: 200,
          approvedLimit: 200,
          addonFeeMonthlyInr: 499,
          status: 'APPROVED',
          requestedAt: '2026-06-12T08:00:00.000Z',
        },
        'APPROVE_QUOTA_REQUEST',
        { actorId: 'actor-1', roleId: 'SUPERADMIN', permissions: [] },
      ),
    (err: unknown) => err instanceof SuperadminUsageQuotaRequestsConflictException,
  );

  const missingDs = {
    isInitialized: true,
    transaction: async (cb: (tx: { query: (sql: string) => Promise<unknown> }) => Promise<void>) =>
      cb({ query: async () => [] }),
  } as unknown as DataSource;
  await assert.rejects(
    () =>
      new SuperadminUsageQuotaRequestsSearchRepository(missingDs).saveAsync(
        {
          id: 'missing',
          libraryId: '20000000-0000-4000-8000-000000000002',
          libraryName: 'Nalanda',
          resourceType: 'MEMBER',
          currentLimit: 100,
          requestedLimit: 200,
          approvedLimit: 200,
          addonFeeMonthlyInr: 0,
          status: 'APPROVED',
          requestedAt: '2026-06-12T08:00:00.000Z',
        },
        'APPROVE_QUOTA_REQUEST',
        { actorId: 'actor-1', roleId: 'SUPERADMIN', permissions: [] },
      ),
    (err: unknown) => err instanceof SuperadminUsageQuotaRequestsNotFoundException,
  );
});

test('usage-quota-requests RAG mapper strips newlines/pipes & DTO class-validator bounds work', () => {
  const responseMapper = new SuperadminUsageQuotaRequestsResponseMapper();
  const ragMapper = new SuperadminUsageQuotaRequestsRagMapper();
  const rag = ragMapper.toRagDocument(
    responseMapper.toListResponse([
      {
        id: 'qr-1',
        libraryId: 'lib-1',
        libraryName: 'Hub\n# Injected | Name',
        resourceType: 'MEMBER',
        currentLimit: 10,
        requestedLimit: 20,
        approvedLimit: null,
        addonFeeMonthlyInr: 0,
        status: 'PENDING',
        submittedBy: { name: 'Secret Person', email: 'secret@example.com', role: 'Admin' },
        requestedAt: '2026-06-12T08:00:00.000Z',
      },
    ]),
  );
  assert.ok(!rag.document.includes('secret@example.com'));
  assert.ok(!rag.document.includes('\n# Injected'));

  const badQuery = plainToInstance(SuperadminUsageQuotaRequestsListQueryDto, { page: 10001, limit: 101, format: 'xml' });
  assert.ok(validateSync(badQuery).length >= 3);
  const badApprove = plainToInstance(SuperadminUsageQuotaRequestsQuotaRequestApproveRequestDto, { requestId: '', approvedLimit: 0 });
  assert.ok(validateSync(badApprove).length >= 2);
  const badReject = plainToInstance(SuperadminUsageQuotaRequestsQuotaRequestRejectRequestDto, { requestId: 'qr-1', rejectionReason: 'no' });
  assert.ok(validateSync(badReject).length >= 1);
  const goodApprove = plainToInstance(SuperadminUsageQuotaRequestsQuotaRequestApproveRequestDto, { requestId: 'qr-1', approvedLimit: 50, addonFeeMonthlyInr: 100 });
  assert.equal(validateSync(goodApprove).length, 0);
});
