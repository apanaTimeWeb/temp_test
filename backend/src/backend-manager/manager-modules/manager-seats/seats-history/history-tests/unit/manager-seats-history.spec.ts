// RESPONSIBILITY: Behavioral unit tests for seats-history (LEFT JOIN audit preservation, 0 days, ESCAPE, dateFrom/dateTo, RAG PII strip).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  MANAGER_SEATS_HISTORY_ERRORS,
  MANAGER_SEATS_HISTORY_MESSAGES,
} from '@/backend-manager/manager-modules/manager-seats/seats-history/history-constants/manager-seats-history.constants.js';
import {
  ManagerSeatsHistoryDatabaseUnavailableException,
  ManagerSeatsHistoryForbiddenException,
  ManagerSeatsHistoryNotFoundException,
  ManagerSeatsHistoryTransactionFailedException,
  ManagerSeatsHistoryValidationException,
} from '@/backend-manager/manager-modules/manager-seats/seats-history/history-exceptions/manager-seats-history.exceptions.js';
import { ManagerSeatsHistoryMapper } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-mappers/manager-seats-history.mapper.js';
import { mapManagerSeatsHistoryListToRag } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-mappers/manager-seats-history-rag.mapper.js';
import { ManagerSeatsHistoryRepository } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-repositories/manager-seats-history.repository.js';
import {
  normalizeHistStatus,
  resolveScopedHistBranch,
} from '@/backend-manager/manager-modules/manager-seats/seats-history/history-services/manager-seats-history-guard.helper.js';
import { ManagerSeatsHistoryService } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-services/manager-seats-history.service.js';
import { MANAGERSEATSHISTORY_8_STATES } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-tests/fixtures/manager-seats-history-8states.fixture.js';
import { createManagerSeatsHistoryHarness } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-tests/harness/manager-seats-history.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BRANCH_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ROW_ID = '22222222-2222-4222-8222-222222222222';
const MEM_ID = '33333333-3333-4333-8333-333333333333';

describe('ManagerSeatsHistory unit suite', () => {
  it('preserves 0 days, omits fabricated smartId/shift/Present defaults, and surfaces deleted/transferred flags', () => {
    assert.equal(Object.keys(MANAGERSEATSHISTORY_8_STATES).length, 8);
    assert.equal(createManagerSeatsHistoryHarness().buildMeta(0, 1, 25).totalPages, 0);
    assert.equal(normalizeHistStatus('released'), 'RELEASED');
    assert.equal(normalizeHistStatus('ALL'), undefined);
    assert.throws(() => normalizeHistStatus('GHOST'), ManagerSeatsHistoryValidationException);
    assert.throws(() => resolveScopedHistBranch(BRANCH_B, { actorBranchId: BRANCH_A }), ManagerSeatsHistoryForbiddenException);

    const mapped = ManagerSeatsHistoryMapper.toDomain({
      id: ROW_ID, seat_code: 'A1', member_id: MEM_ID, member_name: 'Riya', member_code: null,
      shift_name: null, occupied_from: '2026-12-01', occupied_till: null, duration_days: 0,
      reason: 'Admission', status: 'ACTIVE', member_deleted: true, member_transferred: true,
    });
    assert.equal(mapped.smartId, '');
    assert.equal(mapped.shift, '');
    assert.equal(mapped.occupiedTill, '');
    assert.equal(mapped.duration, '0 days');
    assert.equal(mapped.isDeleted, true);
    assert.equal(mapped.isTransferred, true);

    const derived = ManagerSeatsHistoryMapper.toDomain({
      id: ROW_ID, seat_code: 'A1', member_id: MEM_ID, member_name: 'Riya', member_code: 'SM-1',
      shift_name: 'Morning', occupied_from: '2026-12-01', occupied_till: '2026-12-11', duration_days: 99,
      reason: 'Release', status: 'RELEASED',
    });
    assert.equal(derived.durationDays, 10);
    assert.equal(derived.duration, '10 days');

    assert.equal(new ManagerSeatsHistoryValidationException().errorCode, MANAGER_SEATS_HISTORY_ERRORS.VALIDATION_FAILED.errorCode);
    assert.equal(new ManagerSeatsHistoryForbiddenException().getStatus(), 403);
    assert.equal(new ManagerSeatsHistoryNotFoundException().getStatus(), 404);
    assert.equal(new ManagerSeatsHistoryDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerSeatsHistoryTransactionFailedException().getStatus(), 500);
    assert.match(MANAGER_SEATS_HISTORY_MESSAGES.LISTED, /^MANAGER\.SEATS_HISTORY\./);
  });

  it('strips member PII, memberId, branchId, and libraryId while preserving RAG envelope', () => {
    const out = mapManagerSeatsHistoryListToRag({
      success: true, statusCode: 200, message: MANAGER_SEATS_HISTORY_MESSAGES.LISTED, requestId: 'req-1',
      data: [{ id: ROW_ID, seatNo: 'A1', studentName: 'Riya', smartId: 'SM-1', memberId: MEM_ID, branchId: BRANCH_A, libraryId: LIB_ID, status: 'ACTIVE' }],
    }) as { format: string; success: boolean; data: Array<{ source: string; metadata: Record<string, unknown> }> };
    assert.equal(out.format, 'rag');
    assert.equal(out.success, true);
    assert.equal(out.data[0].source, 'manager-seats-history');
    for (const k of ['studentName', 'smartId', 'memberId', 'branchId', 'libraryId', 'email', 'phone']) {
      assert.equal(k in out.data[0].metadata, false);
    }
    assert.equal(out.data[0].metadata.seatNo, 'A1');
  });

  it('uses LEFT JOIN preserving deleted/transferred history, escapes wildcards, filters dateFrom/dateTo, and blocks 403', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em } as unknown as DataSource;
    const service = new ManagerSeatsHistoryService(ds, new ManagerSeatsHistoryRepository());
    const res = await service.listHistory(
      LIB_ID,
      { status: 'active', search: '100%_A', reason: 'Shift_Change', dateFrom: '2026-01-01', dateTo: '2026-12-31' },
      { actorBranchId: BRANCH_A },
    );
    assert.equal(res.meta?.totalPages, 0);
    const listCall = calls.find((c) => c.sql.includes('ORDER BY h.occupied_from DESC'));
    assert.ok(listCall);
    assert.ok(listCall.sql.includes('LEFT JOIN public.admin_members m'));
    assert.equal(listCall.sql.includes('m.deleted_at IS NULL'), false);
    assert.equal(listCall.sql.includes('m.branch_id = h.branch_id'), false);
    assert.ok(listCall.sql.includes("ESCAPE '\\'"));
    assert.ok(listCall.params.includes('%100\\%\\_A%'));
    assert.ok(listCall.params.includes('%Shift\\_Change%'));
    assert.ok(listCall.params.includes('2026-01-01'));
    assert.ok(listCall.params.includes('2026-12-31'));

    await assert.rejects(
      () => service.listHistory(LIB_ID, { branchId: BRANCH_B }, { actorBranchId: BRANCH_A }),
      ManagerSeatsHistoryForbiddenException,
    );

    await assert.rejects(
      () => service.listHistory(LIB_ID, { dateFrom: '2026-02-31' }, { actorBranchId: BRANCH_A }),
      ManagerSeatsHistoryValidationException,
    );
    await assert.rejects(
      () => service.listHistory(LIB_ID, { dateFrom: '2026-12-31', dateTo: '2026-01-01' }, { actorBranchId: BRANCH_A }),
      ManagerSeatsHistoryValidationException,
    );
  });
});
