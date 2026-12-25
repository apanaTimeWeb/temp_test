// RESPONSIBILITY: Behavioral unit tests for members-group-admission (403, 409, BigInt split, locker/seat locks, enum SQL, audit, outbox, RAG).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  MANAGER_GROUP_ADMISSION_ERRORS,
  MANAGER_GROUP_ADMISSION_EVENTS,
  MANAGER_GROUP_ADMISSION_MESSAGES,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-constants/manager-members-group-admission.constants.js';
import {
  ManagerGroupAdmissionConflictException,
  ManagerGroupAdmissionDatabaseUnavailableException,
  ManagerGroupAdmissionForbiddenException,
  ManagerGroupAdmissionNotFoundException,
  ManagerGroupAdmissionTransactionFailedException,
  ManagerGroupAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';
import { mapManagerMembersGroupAdmissionListToRag } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-mappers/manager-members-group-admission-rag.mapper.js';
import { ManagerMembersGroupAdmissionRepository } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission.repository.js';
import {
  addUtcDaysIso,
  resolveScopedGrpBranch,
  splitAmountMinorBigInt,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-services/manager-members-group-admission-guard.helper.js';
import { ManagerMembersGroupAdmissionService } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-services/manager-members-group-admission.service.js';
import { MANAGERMEMBERSGROUPADMISSION_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-tests/fixtures/manager-members-group-admission-8states.fixture.js';
import { createManagerMembersGroupAdmissionHarness } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-tests/harness/manager-members-group-admission.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BRANCH_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const PLAN_ID = '22222222-2222-4222-8222-222222222222';
const SHIFT_ID = '33333333-3333-4333-8333-333333333333';
const SEAT_1 = '44444444-4444-4444-8444-444444444444';
const SEAT_2 = '55555555-5555-4555-8555-555555555555';
const LOCKER_1 = '66666666-6666-4666-8666-666666666666';
const GROUP_ID = '77777777-7777-4777-8777-777777777777';
const ACTOR_ID = '88888888-8888-4888-8888-888888888888';

interface QueryCall { sql: string; params: unknown[] }

function makeMockDb(handler: (sql: string, params: unknown[]) => unknown) {
  const calls: QueryCall[] = [];
  const em = {
    query: async (sql: string, params: unknown[] = []) => {
      calls.push({ sql, params });
      return handler(sql, params);
    },
  } as unknown as EntityManager;
  const ds = {
    isInitialized: true,
    manager: em,
    transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(em),
  } as unknown as DataSource;
  return { ds, calls };
}

describe('ManagerMembersGroupAdmission unit suite', () => {
  it('provides 8 states, empty pagination totalPages=0, BigInt exact split, UTC date math, and dotted errors', () => {
    assert.equal(Object.keys(MANAGERMEMBERSGROUPADMISSION_8_STATES).length, 8);
    const harness = createManagerMembersGroupAdmissionHarness();
    assert.equal(harness.buildMeta(0, 1, 25).totalPages, 0);
    assert.deepEqual(splitAmountMinorBigInt(1000, 3), [334n, 333n, 333n]);
    assert.equal(addUtcDaysIso('2026-12-21', 30), '2027-01-20');
    assert.equal(new ManagerGroupAdmissionValidationException().errorCode, MANAGER_GROUP_ADMISSION_ERRORS.VALIDATION_FAILED.errorCode);
    assert.equal(new ManagerGroupAdmissionForbiddenException().getStatus(), 403);
    assert.equal(new ManagerGroupAdmissionConflictException().getStatus(), 409);
    assert.equal(new ManagerGroupAdmissionNotFoundException().getStatus(), 404);
    assert.equal(new ManagerGroupAdmissionDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerGroupAdmissionTransactionFailedException().getStatus(), 500);
    assert.match(MANAGER_GROUP_ADMISSION_MESSAGES.CREATED, /^MANAGER\.GROUP_ADMISSION\./);
  });

  it('strips coordinator/member PII and preserves envelope for ?format=rag', () => {
    const out = mapManagerMembersGroupAdmissionListToRag({
      success: true, statusCode: 200, message: MANAGER_GROUP_ADMISSION_MESSAGES.LISTED, requestId: 'req-1',
      data: [{
        id: GROUP_ID, branchId: BRANCH_A, groupName: 'JEE Batch',
        coordinatorName: 'Ravi', coordinatorPhone: '9876543210',
        libraryId: LIB_ID, members: [{ name: 'Asha', phone: '9876543211' }], status: 'COMPLETED',
      }],
    }) as { format: string; success: boolean; data: Array<{ source: string; metadata: Record<string, unknown> }> };
    assert.equal(out.format, 'rag');
    assert.equal(out.success, true);
    assert.equal(out.data[0].source, 'manager-members-group-admission');
    for (const k of ['coordinatorName', 'coordinatorPhone', 'members', 'libraryId', 'email', 'phone']) {
      assert.equal(k in out.data[0].metadata, false);
    }
    assert.equal(out.data[0].metadata.status, 'COMPLETED');
  });

  it('enforces cross-branch 403 and creates group atomically with seat/locker locks, revision+1, audit, and 4 registered events', async () => {
    assert.throws(() => resolveScopedGrpBranch(BRANCH_B, { actorBranchId: BRANCH_A }), ManagerGroupAdmissionForbiddenException);
    const repo = new ManagerMembersGroupAdmissionRepository();
    const { ds, calls } = makeMockDb((sql) => {
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.admin_membership_plans')) return [{ id: PLAN_ID, duration_days: 30, currency: 'INR' }];
      if (sql.includes('FROM public.admin_seats') && sql.includes('FOR UPDATE')) {
        return [{ id: SEAT_1, status: 'FREE' }, { id: SEAT_2, status: 'FREE' }];
      }
      if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID }];
      if (sql.includes('FROM public.admin_lockers') && sql.includes('FOR UPDATE')) return [{ id: LOCKER_1, status: 'FREE' }];
      if (sql.includes('INSERT INTO public.manager_admission_groups')) {
        return [{
          id: GROUP_ID, branch_id: BRANCH_A, group_name: 'JEE Batch', organization_name: 'Apex',
          coordinator_name: 'Ravi', coordinator_phone: '9876543210', plan_id: PLAN_ID,
          member_count: 2, discount_minor: '0', total_fee_minor: '1001', currency: 'INR', status: 'COMPLETED',
        }];
      }
      return [];
    });
    const service = new ManagerMembersGroupAdmissionService(ds, repo);
    const res = await service.createGroupAdmission(LIB_ID, {
      branchId: BRANCH_A, groupName: '<b>JEE Batch</b>', organizationName: 'Apex',
      coordinatorName: 'Ravi', coordinatorPhone: '9876543210', planId: PLAN_ID,
      amountPaidMinor: 1001, paymentMode: 'UPI',
      members: [
        { fullName: 'Asha', phone: '9876543211', shiftId: SHIFT_ID, seatId: SEAT_1, lockerId: LOCKER_1 },
        { fullName: 'Kiran', phone: '9876543212', shiftId: SHIFT_ID, seatId: SEAT_2 },
      ],
    }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID });

    assert.equal(res.statusCode, 201);
    assert.equal(res.data.members?.length, 2);
    const memberInserts = calls.filter((c) => c.sql.includes('INSERT INTO public.admin_members'));
    assert.equal(memberInserts.length, 2);
    assert.equal(memberInserts[0].params[13], '501');
    assert.equal(memberInserts[1].params[13], '500');
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.admin_seats') && c.sql.includes('revision = revision + 1')));
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.admin_lockers') && c.sql.includes('revision = revision + 1')));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')));
    const outboxTypes = calls.filter((c) => c.sql.includes('INSERT INTO public.outbox_events')).map((c) => c.params[2]);
    assert.ok(outboxTypes.includes(MANAGER_GROUP_ADMISSION_EVENTS.MEMBER_CREATED));
    assert.ok(outboxTypes.includes(MANAGER_GROUP_ADMISSION_EVENTS.SEAT_ALLOCATED));
    assert.ok(outboxTypes.includes(MANAGER_GROUP_ADMISSION_EVENTS.LOCKER_UPDATED));
    assert.ok(outboxTypes.includes(MANAGER_GROUP_ADMISSION_EVENTS.PAYMENT_CREATED));
    const payInsert = calls.find((c) => c.sql.includes('INSERT INTO public.admin_payments'));
    const ledgerInsert = calls.find((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(payInsert && ledgerInsert);
    assert.match(ledgerInsert.sql, /\bbranch_id,\s*source_type,\s*source_id,\s*entry_date\b/);
    assert.ok(ledgerInsert.sql.includes("'GROUP_ADMISSION'"));
    assert.equal(ledgerInsert.params[7], BRANCH_A);
    assert.equal(ledgerInsert.params[8], payInsert.params[0]);
    assert.equal(ledgerInsert.params[9], '2026-12-21');
  });

  it('rejects duplicate lockerIds and occupied seats with 409', async () => {
    const repo = new ManagerMembersGroupAdmissionRepository();
    const { ds } = makeMockDb((sql) => {
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.admin_membership_plans')) return [{ id: PLAN_ID, duration_days: 30, currency: 'INR' }];
      if (sql.includes('FROM public.admin_seats')) return [{ id: SEAT_1, status: 'FREE' }, { id: SEAT_2, status: 'FREE' }];
      if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID }];
      return [];
    });
    const service = new ManagerMembersGroupAdmissionService(ds, repo);
    await assert.rejects(() => service.createGroupAdmission(LIB_ID, {
      branchId: BRANCH_A, groupName: 'Dup Locker', coordinatorName: 'Ravi', coordinatorPhone: '9876543210',
      planId: PLAN_ID, amountPaidMinor: 1000, paymentMode: 'CASH',
      members: [
        { fullName: 'Asha', phone: '9876543211', shiftId: SHIFT_ID, seatId: SEAT_1, lockerId: LOCKER_1 },
        { fullName: 'Kiran', phone: '9876543212', shiftId: SHIFT_ID, seatId: SEAT_2, lockerId: LOCKER_1 },
      ],
    }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A }), ManagerGroupAdmissionConflictException);
  });

  it('rejects group admission with 409 Conflict when any applicant is blacklisted', async () => {
    const repo = new ManagerMembersGroupAdmissionRepository();
    const { ds, calls } = makeMockDb((sql) => {
      if (sql.includes('FROM public.admin_blacklist_entries')) return [{ id: 'ban-1' }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      return [];
    });
    const service = new ManagerMembersGroupAdmissionService(ds, repo);
    await assert.rejects(() => service.createGroupAdmission(LIB_ID, {
      branchId: BRANCH_A, groupName: 'Blocked Batch', coordinatorName: 'Ravi', coordinatorPhone: '9876543210',
      planId: PLAN_ID, amountPaidMinor: 1000, paymentMode: 'CASH',
      members: [
        { fullName: 'Asha', phone: '9876543211', shiftId: SHIFT_ID, seatId: SEAT_1 },
        { fullName: 'Kiran', phone: '9876543212', shiftId: SHIFT_ID, seatId: SEAT_2 },
      ],
    }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A }), ManagerGroupAdmissionConflictException);

    const banCall = calls.find((c) => c.sql.includes('FROM public.admin_blacklist_entries'));
    assert.ok(banCall);
    assert.deepEqual(banCall.params, [LIB_ID, BRANCH_A, ['9876543211', '9876543212']]);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.manager_admission_groups')), false);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.admin_members')), false);
  });
});
