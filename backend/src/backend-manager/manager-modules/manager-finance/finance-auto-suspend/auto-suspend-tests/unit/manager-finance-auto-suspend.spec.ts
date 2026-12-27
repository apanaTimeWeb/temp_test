// RESPONSIBILITY: Behavioral unit tests covering 8 states, BigInt dueFeeMinor, live PG enums ('FREE'/'RELEASED'), branch isolation, FOR UPDATE, audit_logs/outbox reason tracking, formula-safe CSV, RAG PII stripping, and DB error propagation.

import 'reflect-metadata';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { MANAGER_AUTO_SUSPEND_EVENTS } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-constants/manager-finance-auto-suspend.constants.js';
import { ManagerFinanceAutoSuspendQueryController } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-controllers/manager-finance-auto-suspend-query.controller.js';
import {
  ManagerAutoSuspendActionDto,
  ManagerAutoSuspendQueryDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-dto/manager-finance-auto-suspend.dto.js';
import {
  ManagerFinanceAutoSuspendConflictException,
  ManagerFinanceAutoSuspendDatabaseUnavailableException,
  ManagerFinanceAutoSuspendForbiddenException,
  ManagerFinanceAutoSuspendNotFoundException,
  ManagerFinanceAutoSuspendTransactionFailedException,
  ManagerFinanceAutoSuspendValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-exceptions/manager-finance-auto-suspend.exceptions.js';
import { parseSafeDueMinor } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-mappers/manager-finance-auto-suspend.mapper.js';
import { mapManagerFinanceAutoSuspendListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-mappers/manager-finance-auto-suspend-rag.mapper.js';
import { ManagerFinanceAutoSuspendReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend-read.repository.js';
import { ManagerFinanceAutoSuspendRepository } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend.repository.js';
import { runAutoSuspendOp } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-services/manager-finance-auto-suspend-guard.helper.js';
import { ManagerFinanceAutoSuspendService } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-services/manager-finance-auto-suspend.service.js';
import { MANAGERFINANCEAUTOSUSPEND_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-tests/fixtures/manager-finance-auto-suspend-8states.fixture.js';
import { createManagerFinanceAutoSuspendHarness } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-tests/harness/manager-finance-auto-suspend.harness.js';

import type { DataSource } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_A = '22222222-2222-4222-8222-222222222222';
const BRANCH_B = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const MEMBER_ID = '55555555-5555-4555-8555-555555555555';
const SEAT_ID = '66666666-6666-4666-8666-666666666666';

interface RecordedQuery {
  sql: string;
  params: unknown[];
}

function makeMemberRow(overrides: Record<string, unknown> = {}) {
  return {
    id: MEMBER_ID,
    branchId: BRANCH_A,
    smartId: 'LIB-101',
    studentName: 'Aarav Sharma',
    phone: '9876543210',
    seatCode: 'A-1',
    shift: 'Morning',
    lastPaymentDate: '2026-11-01',
    daysOverdue: 12,
    suspendedSince: '2026-12-09',
    status: 'ACTIVE',
    feeStatus: 'DUE',
    dueFeeMinorText: '150000',
    consecutiveAbsentDays: 4,
    expiryDate: '2026-12-09',
    reason: 'Overdue Fee',
    ...overrides,
  };
}

function makeService(queryFn: (sql: string, params: unknown[]) => Promise<unknown>) {
  const queries: RecordedQuery[] = [];
  const exec = async (sql: string, params: unknown[] = []) => {
    queries.push({ sql, params });
    return queryFn(sql, params);
  };
  const manager = { query: exec };
  const ds = {
    isInitialized: true,
    manager,
    transaction: async <T>(cb: (em: typeof manager) => Promise<T>) => cb(manager),
  } as unknown as DataSource;
  const readRepo = new ManagerFinanceAutoSuspendReadRepository();
  const repo = new ManagerFinanceAutoSuspendRepository(readRepo);
  const service = new ManagerFinanceAutoSuspendService(ds, repo, readRepo);
  return { service, queries };
}

describe('ManagerFinanceAutoSuspend unit suite', () => {
  it('provides all 8 canonical fixture states, pagination meta, and BigInt dueFeeMinor guard', () => {
    assert.equal(Object.keys(MANAGERFINANCEAUTOSUSPEND_8_STATES).length, 8);
    assert.equal(MANAGERFINANCEAUTOSUSPEND_8_STATES.empty.total, 0);
    const meta = createManagerFinanceAutoSuspendHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(parseSafeDueMinor('150000'), 150000);
    assert.equal(parseSafeDueMinor('-50'), 0);
    assert.throws(() => parseSafeDueMinor('99999999999999999999'), ManagerFinanceAutoSuspendValidationException);
  });

  it('sanitizes DTO inputs, rejects invalid status, and wraps/scrubs RAG envelope on GET /', async () => {
    const q = plainToInstance(ManagerAutoSuspendQueryDto, { status: 'suspended', search: '  <b>Aarav</b>  ' });
    assert.deepEqual(await validate(q), []);
    assert.equal(q.status, 'SUSPENDED');
    assert.equal(q.search, 'Aarav');

    const bad = plainToInstance(ManagerAutoSuspendQueryDto, { status: 'GHOST' });
    assert.ok((await validate(bad)).length > 0);

    const act = plainToInstance(ManagerAutoSuspendActionDto, { reason: '  <script>x</script>Manual waive  ' });
    assert.deepEqual(await validate(act), []);
    assert.equal(act.reason, 'xManual waive');

    const rag = mapManagerFinanceAutoSuspendListToRag(MANAGERFINANCEAUTOSUSPEND_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-finance-auto-suspend');
    assert.equal('email' in rag[0].metadata, false);

    const { service, queries } = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('COUNT(*)::int AS total')) return [{ total: 1 }];
      if (sql.includes('FROM public.admin_auto_suspend_rules')) return [{ days_before_suspend: 7, grace_days: 7 }];
      if (sql.includes('AS currently_suspended')) return [{ currently_suspended: 1 }];
      if (sql.includes('AS auto_restored_month')) return [{ auto_restored_month: 3, manual_restores: 1 }];
      if (sql.includes('AS "dueFeeMinorText"')) return [makeMemberRow()];
      return [];
    });

    const ctrl = new ManagerFinanceAutoSuspendQueryController(service);
    const req = { tenantContext: { libraryId: LIB_ID, actorId: ACTOR_ID, branchId: BRANCH_A, roles: ['MANAGER'] }, requestId: MEMBER_ID };
    const ragRes = (await ctrl.listQueue(LIB_ID, { branchId: BRANCH_A, format: 'rag' }, req)) as {
      success: boolean;
      format: string;
      meta: { total: number };
      data: Array<{ metadata: Record<string, unknown> }>;
    };
    assert.equal(ragRes.success, true);
    assert.equal(ragRes.format, 'rag');
    assert.equal(ragRes.meta.total, 1);
    assert.equal('studentName' in ragRes.data[0].metadata, false);
    assert.equal('smartId' in ragRes.data[0].metadata, false);
    assert.equal('phone' in ragRes.data[0].metadata, false);

    const allSql = queries.map((x) => x.sql).join('\n');
    assert.equal(allSql.includes('double precision'), false);
    assert.equal(allSql.includes('CURRENT_DATE'), false);
    assert.ok(allSql.includes('p.branch_id = m.branch_id'));
    assert.ok(allSql.includes('s.branch_id = m.branch_id'));
  });

  it('suspends using FREE seat enum + RELEASED history enum, audits reason, emits registered events, and enforces cross-branch 403', async () => {
    const cross = makeService(async (sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FOR UPDATE')) {
        return [{ id: MEMBER_ID, branch_id: BRANCH_B, seat_id: SEAT_ID, status: 'ACTIVE', fee_status: 'DUE', due_fee_minor_text: '150000', consecutive_absent_days: 5, revision: 1 }];
      }
      return [];
    });
    await assert.rejects(
      () => cross.service.suspendMember(LIB_ID, MEMBER_ID, { reason: 'Overdue' }, { actorBranchId: BRANCH_A }),
      ManagerFinanceAutoSuspendForbiddenException,
    );
    await assert.rejects(
      () => cross.service.reinstateMember(LIB_ID, MEMBER_ID, { reason: 'Paid' }, { actorBranchId: BRANCH_A }),
      ManagerFinanceAutoSuspendForbiddenException,
    );

    const same = makeService(async (sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FOR UPDATE')) {
        const isReinstate = same.queries.some((q) => q.sql.includes('INSERT INTO public.audit_logs'));
        return [{ id: MEMBER_ID, branch_id: BRANCH_A, seat_id: SEAT_ID, phone: '9876543210', status: isReinstate ? 'SUSPENDED' : 'ACTIVE', fee_status: 'DUE', due_fee_minor_text: '150000', consecutive_absent_days: 5, revision: 1 }];
      }
      if (sql.includes('AS "dueFeeMinorText"')) return [makeMemberRow({ status: 'SUSPENDED', seatCode: null })];
      if (sql.includes('FROM public.manager_payment_promises')) return [];
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.admin_auto_suspend_rules')) return [{ release_seat_on_suspend: true }];
      return [];
    });

    await same.service.suspendMember(LIB_ID, MEMBER_ID, { reason: 'Fee overdue 12d' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER', requestId: MEMBER_ID });
    await same.service.reinstateMember(LIB_ID, MEMBER_ID, { reason: 'Verified receipt' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER', requestId: MEMBER_ID });

    const sqls = same.queries.map((x) => x.sql).join('\n');
    assert.equal(sqls.includes("'AVAILABLE'"), false);
    assert.ok(sqls.includes("'FREE'::public.admin_seats_status_enum"));
    assert.ok(sqls.includes('NOT EXISTS ('));
    assert.ok(sqls.includes('enabled = true'));
    assert.ok(sqls.includes("'RELEASED'::public.manager_seat_allocation_history_status_enum"));
    assert.ok(sqls.includes('branch_id = $3::uuid') && sqls.includes("status = 'SUSPENDED'"));
    assert.ok(sqls.includes('revision = revision + 1'));

    // Guard checks: BLOCKED member cannot be reinstated, active payment promise blocks suspend
    const blocked = makeService(async (sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FOR UPDATE')) return [{ id: MEMBER_ID, branch_id: BRANCH_A, seat_id: SEAT_ID, status: 'BLOCKED', fee_status: 'DUE', due_fee_minor_text: '0', consecutive_absent_days: 0, revision: 1 }];
      return [];
    });
    await assert.rejects(() => blocked.service.reinstateMember(LIB_ID, MEMBER_ID, {}, { actorBranchId: BRANCH_A }), ManagerFinanceAutoSuspendConflictException);

    const promised = makeService(async (sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FOR UPDATE')) return [{ id: MEMBER_ID, branch_id: BRANCH_A, seat_id: SEAT_ID, status: 'ACTIVE', fee_status: 'DUE', due_fee_minor_text: '50000', consecutive_absent_days: 0, revision: 1 }];
      if (sql.includes('FROM public.manager_payment_promises')) return [{ id: 'ptp-1' }];
      return [];
    });
    await assert.rejects(() => promised.service.suspendMember(LIB_ID, MEMBER_ID, {}, { actorBranchId: BRANCH_A }), ManagerFinanceAutoSuspendConflictException);

    const audits = same.queries.filter((x) => x.sql.includes('INSERT INTO public.audit_logs'));
    assert.equal(audits.length, 2);
    assert.ok(String(audits[0].params[8]).includes('Fee overdue 12d'));
    assert.ok(String(audits[1].params[7]).includes('150000'));
    assert.ok(String(audits[1].params[8]).includes('Verified receipt'));

    const emitted = same.queries.filter((x) => x.sql.includes('INSERT INTO public.outbox_events')).map((x) => x.params[2]);
    assert.deepEqual(emitted, [MANAGER_AUTO_SUSPEND_EVENTS.EXECUTED, MANAGER_AUTO_SUSPEND_EVENTS.MEMBER_RESTORED]);
  });

  it('exports formula-safe CSV with tenant business date and propagates DB errors without fake fallbacks', async () => {
    const { service } = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('COUNT(*)::int AS total')) return [{ total: 1 }];
      if (sql.includes('AS "dueFeeMinorText"')) return [makeMemberRow({ studentName: '=SUM(1,2)' })];
      return [];
    });

    const csvRes = await service.exportCsv(LIB_ID, { branchId: BRANCH_A }, { actorBranchId: BRANCH_A });
    assert.equal(csvRes.data.filename, 'manager-auto-suspend-2026-12-21.csv');
    assert.ok(csvRes.data.csv.includes(`"'=SUM(1,2)"`));

    const missing = makeService(async (sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      return [];
    });
    await assert.rejects(() => missing.service.suspendMember(LIB_ID, MEMBER_ID), ManagerFinanceAutoSuspendNotFoundException);

    const unavailable = new ManagerFinanceAutoSuspendService(
      undefined,
      new ManagerFinanceAutoSuspendRepository(new ManagerFinanceAutoSuspendReadRepository()),
      new ManagerFinanceAutoSuspendReadRepository(),
    );
    await assert.rejects(() => unavailable.listQueue(LIB_ID, {}), ManagerFinanceAutoSuspendDatabaseUnavailableException);

    const failing = makeService(async () => {
      throw new Error('pg fail');
    });
    await assert.rejects(() => failing.service.listQueue(LIB_ID, {}), ManagerFinanceAutoSuspendTransactionFailedException);
  });

  it('evaluates live POST /kiosk-check for blacklisted, suspended, expired promise-exempt, and active members', async () => {
    const makeKiosk = (member: Record<string, unknown>, blacklisted = false, hasPromise = false) =>
      makeService(async (sql) => {
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-27' }];
        if (sql.includes('FROM public.admin_members')) return [member];
        if (sql.includes('FROM public.admin_blacklist_entries')) return blacklisted ? [{ id: 'bl-1' }] : [];
        if (sql.includes('FROM public.manager_payment_promises')) return hasPromise ? [{ id: 'pp-1' }] : [];
        return [];
      });

    const bl = await makeKiosk({ id: MEMBER_ID, branch_id: BRANCH_A, phone: '9876543210', status: 'ACTIVE', expiry_date: '2027-01-31', suspended_since: null, consecutive_absent_days: 0 }, true).service.checkKioskAccess(LIB_ID, { memberId: MEMBER_ID }, { actorBranchId: BRANCH_A });
    assert.equal(bl.data.allowed, false);
    assert.equal(bl.data.reason, 'BLACKLISTED');
    assert.equal(bl.data.isBlacklisted, true);

    const susp = await makeKiosk({ id: MEMBER_ID, branch_id: BRANCH_A, phone: '9876543210', status: 'SUSPENDED', expiry_date: '2026-12-20', suspended_since: '2026-12-21', consecutive_absent_days: 4 }).service.checkKioskAccess(LIB_ID, { memberId: MEMBER_ID }, { actorBranchId: BRANCH_A });
    assert.equal(susp.data.allowed, false);
    assert.equal(susp.data.reason, 'MEMBER_SUSPENDED');
    assert.equal(susp.data.daysOverdue, 7);

    const exempt = await makeKiosk({ id: MEMBER_ID, branch_id: BRANCH_A, phone: '9876543210', status: 'EXPIRED', expiry_date: '2026-12-24', suspended_since: null, consecutive_absent_days: 0 }, false, true).service.checkKioskAccess(LIB_ID, { memberId: MEMBER_ID }, { actorBranchId: BRANCH_A });
    assert.equal(exempt.data.allowed, true);
    assert.equal(exempt.data.reason, 'PAYMENT_PROMISE_EXEMPTION');
    assert.equal(exempt.data.hasActivePaymentPromise, true);

    await assert.rejects(
      () => makeKiosk({ id: MEMBER_ID, branch_id: BRANCH_B, phone: '9876543210', status: 'ACTIVE', expiry_date: '2027-01-31', suspended_since: null, consecutive_absent_days: 0 }).service.checkKioskAccess(LIB_ID, { memberId: MEMBER_ID }, { actorBranchId: BRANCH_A }),
      ManagerFinanceAutoSuspendForbiddenException,
    );

    // runAutoSuspendOp maps PG 23505 -> 409 Conflict and 22P02 -> 400 Validation
    await assert.rejects(
      () => runAutoSuspendOp(async () => { throw Object.assign(new Error('dup'), { code: '23505' }); }),
      ManagerFinanceAutoSuspendConflictException,
    );
    await assert.rejects(
      () => runAutoSuspendOp(async () => { throw Object.assign(new Error('bad uuid'), { driverError: { code: '22P02' } }); }),
      ManagerFinanceAutoSuspendValidationException,
    );
  });
});
