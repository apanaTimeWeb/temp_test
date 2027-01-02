// RESPONSIBILITY: Behavioral unit tests for manager-finance-trust-scores (enums, RBAC, CSV, RAG, pagination, errors).
// FLOW: npx tsx --test -> service / repository / mappers / guards / exceptions

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DataSource, EntityManager } from 'typeorm';

import { MANAGER_TRUST_BADGES } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-constants/manager-finance-trust-scores.constants.js';
import {
  ManagerFinanceTrustScoresDatabaseUnavailableException,
  ManagerFinanceTrustScoresForbiddenException,
  ManagerFinanceTrustScoresNotFoundException,
  ManagerFinanceTrustScoresTransactionFailedException,
  ManagerFinanceTrustScoresValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-exceptions/manager-finance-trust-scores.exceptions.js';
import { mapManagerFinanceTrustScoresListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-mappers/manager-finance-trust-scores-rag.mapper.js';
import { ManagerFinanceTrustScoresMapper } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-mappers/manager-finance-trust-scores.mapper.js';
import { ManagerFinanceTrustScoresRepository } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-repositories/manager-finance-trust-scores.repository.js';
import {
  escapeTrustCsvCell,
  normalizeTrustBadgeFilter,
  runTrustOp,
  sanitizeTrustText,
} from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-services/manager-finance-trust-scores-guard.helper.js';
import { ManagerFinanceTrustScoresService } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-services/manager-finance-trust-scores.service.js';
import { MANAGERFINANCETRUSTSCORES_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-tests/fixtures/manager-finance-trust-scores-8states.fixture.js';
import { createManagerFinanceTrustScoresHarness } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-tests/harness/manager-finance-trust-scores.harness.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BR_A = '22222222-2222-4222-8222-222222222222';
const BR_B = '33333333-3333-4333-8333-333333333333';
const SCORE_ID = '44444444-4444-4444-8444-444444444444';
const MEM_ID = '55555555-5555-4555-8555-555555555555';

function sampleRow(overrides: Record<string, unknown> = {}) {
  return {
    id: SCORE_ID, branchId: BR_A, memberId: MEM_ID, smartId: 'SM-77', studentName: 'Kiran',
    phone: '9999999999', shift: 'Morning', trustScore: 88, totalPromises: 5,
    timesChanged: 1, fulfilledCount: 4, badge: 'RELIABLE', ...overrides,
  };
}

function makeDs(handler: (sql: string, params?: unknown[]) => unknown) {
  const manager = { query: async (sql: string, params?: unknown[]) => handler(sql, params) } as unknown as EntityManager;
  return { isInitialized: true, manager } as unknown as DataSource;
}

describe('ManagerFinanceTrustScores behavioral suite', () => {
  it('supports 8 states, live badge allowlist, sanitize, formula CSV, and dotted exceptions', () => {
    assert.equal(Object.keys(MANAGERFINANCETRUSTSCORES_8_STATES).length, 8);
    assert.deepEqual([...MANAGER_TRUST_BADGES], ['RELIABLE', 'MODERATE', 'LOW']);
    assert.equal(normalizeTrustBadgeFilter('reliable'), 'RELIABLE');
    assert.equal(normalizeTrustBadgeFilter('ALL'), undefined);
    assert.throws(() => normalizeTrustBadgeFilter('HIGH'), ManagerFinanceTrustScoresValidationException);
    assert.equal(sanitizeTrustText('<b>Ok\u0000</b>', 20), 'Ok');
    assert.equal(escapeTrustCsvCell('=1+1'), `"'=1+1"`);
    assert.equal(escapeTrustCsvCell('  =CMD()'), `"'  =CMD()"`);
    assert.equal(escapeTrustCsvCell('\uFEFF+1'), `"'\uFEFF+1"`);
    assert.equal(new ManagerFinanceTrustScoresValidationException().errorCode, 'MANAGER.TRUST_SCORES.VALIDATION_FAILED');
    assert.equal(new ManagerFinanceTrustScoresForbiddenException().getStatus(), 403);
    assert.equal(new ManagerFinanceTrustScoresNotFoundException().getStatus(), 404);
    assert.equal(new ManagerFinanceTrustScoresDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerFinanceTrustScoresTransactionFailedException().getStatus(), 500);
  });

  it('clamps trustScore metrics, preserves null shift as empty string, and strips all PII in envelope RAG projection', () => {
    assert.equal(ManagerFinanceTrustScoresMapper.toDomain(sampleRow({ trustScore: 150 })).trustScore, 100);
    assert.equal(ManagerFinanceTrustScoresMapper.toDomain(sampleRow({ trustScore: -5 })).trustScore, 0);
    assert.equal(ManagerFinanceTrustScoresMapper.toDomain(sampleRow({ shift: null })).shift, '');
    assert.equal(ManagerFinanceTrustScoresMapper.toDomain(sampleRow({ shift: '' })).shift, '');

    const rag = mapManagerFinanceTrustScoresListToRag({
      success: true,
      data: [{ ...sampleRow(), email: 'k@x.com', libraryId: LIB_ID, token: 'secret' }],
      meta: createManagerFinanceTrustScoresHarness().buildMeta(1, 1, 25),
    }) as { format: string; meta: { totalPages: number }; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.totalPages, 1);
    for (const k of ['email', 'phone', 'name', 'studentName', 'smartId', 'libraryId', 'token']) {
      assert.equal(k in rag.data[0].metadata, false);
    }
  });

  it('lists with totalPages=0, blocks cross-branch 403, exports tenant CSV, and propagates 503/500', async () => {
    const repo = new ManagerFinanceTrustScoresRepository();
    const dsEmpty = makeDs((sql) => (sql.includes('FROM public.branches') ? [{ ok: 1 }] : sql.includes('COUNT(*)') ? [{ total: 0 }] : []));
    const svcEmpty = new ManagerFinanceTrustScoresService(dsEmpty, repo);
    const list = await svcEmpty.listTrustScores(LIB_ID, { page: 1, limit: 25, branchId: BR_A }, { actorBranchId: BR_A });
    assert.equal(list.meta?.totalPages, 0);
    await assert.rejects(() => svcEmpty.listTrustScores(LIB_ID, { branchId: BR_B }, { actorBranchId: BR_A }), ManagerFinanceTrustScoresForbiddenException);

    const dsCsv = makeDs((sql) => (sql.includes('FROM public.libraries') ? [{ businessDate: '2026-12-21' }] : sql.includes('COUNT(*)') ? [{ total: 1 }] : [sampleRow({ studentName: '=SUM(1,2)', shift: null })]));
    const csv = await new ManagerFinanceTrustScoresService(dsCsv, repo).exportCsv(LIB_ID, {}, {});
    assert.equal(csv.data.filename, 'manager-trust-scores-2026-12-21.csv');
    assert.match(csv.data.csv, /"'=SUM\(1,2\)"/);
    assert.doesNotMatch(csv.data.csv, /"Full Day"/);

    await assert.rejects(() => new ManagerFinanceTrustScoresService(undefined, repo).listTrustScores(LIB_ID, {}), ManagerFinanceTrustScoresDatabaseUnavailableException);
    await assert.rejects(() => new ManagerFinanceTrustScoresService(makeDs(() => { throw new Error('pg err'); }), repo).listTrustScores(LIB_ID, {}), ManagerFinanceTrustScoresTransactionFailedException);
  });

  it('enforces SQL branch_id before LIMIT 1, rejects wildcard smartId, escapes LIKE, and handles 403/404', async () => {
    const repo = new ManagerFinanceTrustScoresRepository();
    const queries: Array<{ sql: string; params?: unknown[] }> = [];
    const dsOk = makeDs((sql, params) => { queries.push({ sql, params }); return [sampleRow({ branchId: BR_A })]; });
    const svcOk = new ManagerFinanceTrustScoresService(dsOk, repo);
    const detail = await svcOk.getBySmartId(LIB_ID, 'SM-77', { actorBranchId: BR_A });
    assert.equal(detail.data.badge, 'RELIABLE');
    assert.ok(queries[0].sql.includes('t.branch_id = $3::uuid'));
    assert.ok(queries[0].sql.includes('m.branch_id = t.branch_id') && queries[0].sql.includes('sh.branch_id = t.branch_id'));

    // Escapes % and _ wildcards in LIKE search
    queries.length = 0;
    const dsSearch = makeDs((sql, params) => { queries.push({ sql, params }); return sql.includes('COUNT(*)') ? [{ total: 0 }] : []; });
    await new ManagerFinanceTrustScoresService(dsSearch, repo).listTrustScores(LIB_ID, { search: '100%_A' });
    assert.ok(queries.some((q) => q.sql.includes("ESCAPE '\\'") && q.params?.includes('%100\\%\\_A%')));

    await assert.rejects(() => svcOk.getBySmartId(LIB_ID, 'SM-77', { actorBranchId: BR_B }), ManagerFinanceTrustScoresForbiddenException);
    await assert.rejects(() => new ManagerFinanceTrustScoresService(makeDs(() => []), repo).getBySmartId(LIB_ID, 'MISSING'), ManagerFinanceTrustScoresNotFoundException);
    await assert.rejects(() => svcOk.getBySmartId(LIB_ID, '   '), ManagerFinanceTrustScoresValidationException);
    await assert.rejects(() => svcOk.getBySmartId(LIB_ID, '%'), ManagerFinanceTrustScoresValidationException);
    await assert.rejects(() => svcOk.getBySmartId(LIB_ID, '../admin'), ManagerFinanceTrustScoresValidationException);

    // S17-B1: CTE derives 50 / MODERATE when fulfilled_count=0, changed_count=0, broken_count=0 even if legacy t row holds 100/RELIABLE.
    queries.length = 0;
    await new ManagerFinanceTrustScoresService(dsSearch, repo).listTrustScores(LIB_ID, {});
    assert.ok(queries[0].sql.includes('COALESCE(dp.times_changed, t.times_changed, 0) + COALESCE(dp.broken_count, 0) + COALESCE(dp.fulfilled_count, t.fulfilled_count, 0)) = 0'));
    assert.ok(queries[0].sql.includes('THEN 50'));

    // runTrustOp maps PG 22P02 -> 400 Validation
    await assert.rejects(
      () => runTrustOp(async () => { throw Object.assign(new Error('bad uuid'), { driverError: { code: '22P02' } }); }),
      ManagerFinanceTrustScoresValidationException,
    );
  });
});
