// RESPONSIBILITY: Behavioral unit tests for members-enquiries (branch 403, date/status guards, SQL, audit, outbox, RAG, exceptions).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  MANAGER_MEMBERS_ENQUIRIES_AUDIT_RESOURCE_TYPES,
  MANAGER_MEMBERS_ENQUIRIES_ERRORS,
  MANAGER_MEMBERS_ENQUIRIES_EVENTS,
  MANAGER_MEMBERS_ENQUIRIES_MESSAGES,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';
import {
  ManagerMembersEnquiriesConflictException,
  ManagerMembersEnquiriesDatabaseUnavailableException,
  ManagerMembersEnquiriesForbiddenException,
  ManagerMembersEnquiriesNotFoundException,
  ManagerMembersEnquiriesTransactionFailedException,
  ManagerMembersEnquiriesValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-exceptions/manager-members-enquiries.exceptions.js';
import { mapManagerMembersEnquiriesListToRag } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-mappers/manager-members-enquiries-rag.mapper.js';
import { ManagerMembersEnquiriesRepository } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries.repository.js';
import {
  assertValidEnqDate,
  resolveScopedEnqBranch,
  runEnqOp,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-services/manager-members-enquiries-guard.helper.js';
import { ManagerMembersEnquiriesService } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-services/manager-members-enquiries.service.js';
import { MANAGERMEMBERSENQUIRIES_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-tests/fixtures/manager-members-enquiries-8states.fixture.js';
import { createManagerMembersEnquiriesHarness } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-tests/harness/manager-members-enquiries.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BRANCH_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ENQ_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const ACTOR_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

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
  return { ds, em, calls };
}

describe('ManagerMembersEnquiries unit suite', () => {
  it('provides 8 states, empty pagination totalPages=0, and dotted error/message keys', () => {
    assert.equal(Object.keys(MANAGERMEMBERSENQUIRIES_8_STATES).length, 8);
    const harness = createManagerMembersEnquiriesHarness();
    const emptyMeta = harness.buildMeta(0, 1, 25);
    assert.equal(emptyMeta.totalPages, 0);
    assert.equal(emptyMeta.hasNextPage, false);
    assert.equal(emptyMeta.hasPrevPage, false);

    assert.equal(new ManagerMembersEnquiriesValidationException().errorCode, MANAGER_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.errorCode);
    assert.equal(new ManagerMembersEnquiriesForbiddenException().getStatus(), 403);
    assert.equal(new ManagerMembersEnquiriesNotFoundException().getStatus(), 404);
    assert.equal(new ManagerMembersEnquiriesDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerMembersEnquiriesTransactionFailedException().getStatus(), 500);
    assert.match(MANAGER_MEMBERS_ENQUIRIES_MESSAGES.LISTED, /^MANAGER\.ENQUIRIES\./);
  });

  it('strips PII and preserves canonical envelope for ?format=rag', () => {
    const envelope = {
      success: true,
      statusCode: 200,
      message: MANAGER_MEMBERS_ENQUIRIES_MESSAGES.LISTED,
      requestId: 'req-1',
      data: [{
        id: ENQ_ID, branchId: BRANCH_A, name: 'Asha', phone: '9876543210',
        notes: 'Private note', libraryId: LIB_ID, status: 'NEW', source: 'Walk-In',
      }],
    };
    const out = mapManagerMembersEnquiriesListToRag(envelope) as {
      format: string;
      success: boolean;
      data: Array<{ source: string; metadata: Record<string, unknown> }>;
    };
    assert.equal(out.format, 'rag');
    assert.equal(out.success, true);
    assert.equal(out.data[0].source, 'manager-members-enquiries');
    for (const key of ['name', 'phone', 'notes', 'libraryId', 'email']) {
      assert.equal(key in out.data[0].metadata, false);
    }
    assert.equal(out.data[0].metadata.status, 'NEW');
  });

  it('enforces cross-branch 403 isolation and strict calendar date validation', () => {
    assert.throws(
      () => resolveScopedEnqBranch(BRANCH_B, { actorBranchId: BRANCH_A }),
      ManagerMembersEnquiriesForbiddenException,
    );
    assert.equal(resolveScopedEnqBranch(undefined, { actorBranchId: BRANCH_A }), BRANCH_A);
    assert.equal(assertValidEnqDate('2026-02-28', 'date'), '2026-02-28');
    assert.throws(() => assertValidEnqDate('2026-02-30', 'date'), ManagerMembersEnquiriesValidationException);
  });

  it('creates enquiry with tenant businessDate, audit_logs, and registered outbox event', async () => {
    const repo = new ManagerMembersEnquiriesRepository();
    const { ds, calls } = makeMockDb((sql) => {
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.admin_enquiries') && sql.includes('LIMIT 1')) {
        if (sql.includes("status IN ('NEW', 'FOLLOW_UP', 'VISITED')")) return [];
        return [{
          id: ENQ_ID, branch_id: BRANCH_A, name: 'Riya', phone: '9876543210',
          preferred_shift: 'Morning', source: 'Walk-In', handled_by: 'Manager',
          status: 'NEW', lost_reason: null, notes: null, enquiry_date: '2026-12-21',
          converted_member_id: null, created_at: '2026-12-21T10:00:00Z',
        }];
      }
      return [];
    });
    const service = new ManagerMembersEnquiriesService(ds, repo);
    const res = await service.createEnquiry(
      LIB_ID,
      { name: '<b>Riya</b>', phone: '9876543210', preferredShift: 'Morning' },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID },
    );
    assert.equal(res.statusCode, 201);
    assert.equal(res.message, MANAGER_MEMBERS_ENQUIRIES_MESSAGES.CREATED);
    const insertEnq = calls.find((c) => c.sql.includes('INSERT INTO public.admin_enquiries'));
    assert.ok(insertEnq);
    assert.equal(insertEnq.params[9], '2026-12-21');
    assert.equal(insertEnq.params[3], 'Riya');
    const outbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.ok(outbox);
    assert.equal(outbox.params[2], MANAGER_MEMBERS_ENQUIRIES_EVENTS.CREATED);
    const audit = calls.find((c) => c.sql.includes('INSERT INTO public.audit_logs'));
    assert.ok(audit);
    assert.equal(audit.params[3], MANAGER_MEMBERS_ENQUIRIES_EVENTS.CREATED);
    assert.equal(audit.params[4], MANAGER_MEMBERS_ENQUIRIES_AUDIT_RESOURCE_TYPES.ENQUIRY);
  });

  it('locks FOR UPDATE, bumps revision, rejects cross-branch follow-up/delete with 403, and emits registered events', async () => {
    const repo = new ManagerMembersEnquiriesRepository();
    const { ds, calls } = makeMockDb((sql) => {
      if (sql.includes('FOR UPDATE') && sql.includes('lost_reason')) {
        return [{ id: ENQ_ID, branch_id: BRANCH_A, status: 'NEW', lost_reason: null }];
      }
      if (sql.includes('FOR UPDATE')) return [{ id: ENQ_ID, branch_id: BRANCH_A, status: 'NEW' }];
      if (sql.includes('FROM public.admin_enquiries') && sql.includes('LIMIT 1')) {
        return [{
          id: ENQ_ID, branch_id: BRANCH_A, name: 'Riya', phone: '9876543210',
          preferred_shift: null, source: 'Walk-In', handled_by: 'Manager',
          status: 'FOLLOW_UP', lost_reason: null, notes: null, enquiry_date: '2026-12-21',
          converted_member_id: null, created_at: '2026-12-21T10:00:00Z',
        }];
      }
      if (sql.includes('RETURNING id')) return [{ id: ENQ_ID }];
      return [];
    });
    const service = new ManagerMembersEnquiriesService(ds, repo);
    await service.addFollowUp(
      LIB_ID, ENQ_ID, { date: '2026-12-22', remark: 'Called candidate' },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID },
    );
    const outboxTypes = calls.filter((c) => c.sql.includes('INSERT INTO public.outbox_events')).map((c) => c.params[2]);
    assert.deepEqual(outboxTypes, [MANAGER_MEMBERS_ENQUIRIES_EVENTS.FOLLOW_UP_ADDED, MANAGER_MEMBERS_ENQUIRIES_EVENTS.STATUS_UPDATED]);
    const followUpAudit = calls.find((c) => c.sql.includes('INSERT INTO public.audit_logs'));
    assert.equal(followUpAudit?.params[3], MANAGER_MEMBERS_ENQUIRIES_EVENTS.FOLLOW_UP_ADDED);
    assert.equal(followUpAudit?.params[4], MANAGER_MEMBERS_ENQUIRIES_AUDIT_RESOURCE_TYPES.ENQUIRY);
    assert.ok(calls.some((c) => c.sql.includes('revision = revision + 1')));

    await assert.rejects(
      () => service.bulkDeleteEnquiries(LIB_ID, [ENQ_ID], { actorId: ACTOR_ID, actorBranchId: BRANCH_B }),
      ManagerMembersEnquiriesForbiddenException,
    );

    // Regression: TypeORM returns [rows, affectedCount] tuple for UPDATE ... RETURNING.
    const delMock = makeMockDb((sql) => {
      if (sql.includes('FOR UPDATE')) return [{ id: ENQ_ID, branch_id: BRANCH_A }];
      if (sql.includes('RETURNING id')) return [[{ id: ENQ_ID }], 1];
      return [];
    });
    const delRes = await new ManagerMembersEnquiriesService(delMock.ds, repo).bulkDeleteEnquiries(
      LIB_ID, [ENQ_ID], { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID },
    );
    assert.deepEqual(delRes.data, { deletedIds: [ENQ_ID], count: 1 });
    const fuUpdate = delMock.calls.find((c) => c.sql.includes('UPDATE public.admin_enquiry_follow_ups'));
    assert.deepEqual(fuUpdate?.params[1], [ENQ_ID]);
    const delOutbox = delMock.calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params[2] === MANAGER_MEMBERS_ENQUIRIES_EVENTS.DELETED);
    assert.ok(delOutbox, 'Expected DELETED outbox event');
  });

  it('enforces state machine, blocks terminal follow-ups/deletes, blacklist/dup phone, 404 single delete & IST TZ', async () => {
    const repo = new ManagerMembersEnquiriesRepository();
    const convDs = makeMockDb((sql) => (sql.includes('FOR UPDATE') ? [{ id: ENQ_ID, branch_id: BRANCH_A, status: 'CONVERTED', lost_reason: null }] : []));
    const convSvc = new ManagerMembersEnquiriesService(convDs.ds, repo);
    await assert.rejects(
      () => convSvc.updateStatus(LIB_ID, ENQ_ID, { status: 'LOST' }, { actorBranchId: BRANCH_A }),
      ManagerMembersEnquiriesConflictException,
    );
    await assert.rejects(
      () => convSvc.addFollowUp(LIB_ID, ENQ_ID, { date: '2026-12-22', remark: 'Late note' }, { actorBranchId: BRANCH_A }),
      ManagerMembersEnquiriesConflictException,
    );
    await assert.rejects(
      () => convSvc.deleteEnquiry(LIB_ID, ENQ_ID, { actorBranchId: BRANCH_A }),
      ManagerMembersEnquiriesConflictException,
    );

    const openDs = makeMockDb((sql) => (sql.includes('FOR UPDATE') ? [{ id: ENQ_ID, branch_id: BRANCH_A, status: 'NEW', lost_reason: null }] : []));
    await assert.rejects(
      () => new ManagerMembersEnquiriesService(openDs.ds, repo).updateStatus(LIB_ID, ENQ_ID, { status: 'CONVERTED' }, { actorBranchId: BRANCH_A }),
      ManagerMembersEnquiriesConflictException,
    );

    await assert.rejects(
      () => new ManagerMembersEnquiriesService(openDs.ds, repo).createEnquiry(LIB_ID, { name: 'Bad Phone', phone: '1234567890' }, { actorBranchId: BRANCH_A }),
      ManagerMembersEnquiriesValidationException,
    );

    const banDs = makeMockDb((sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.admin_blacklist_entries')) return [{ id: 'ban-1' }];
      return [];
    });
    await assert.rejects(
      () => new ManagerMembersEnquiriesService(banDs.ds, repo).createEnquiry(LIB_ID, { name: 'Banned Lead', phone: '9876543210' }, { actorBranchId: BRANCH_A }),
      ManagerMembersEnquiriesConflictException,
    );

    const missDs = makeMockDb(() => []);
    await assert.rejects(
      () => new ManagerMembersEnquiriesService(missDs.ds, repo).deleteEnquiry(LIB_ID, ENQ_ID, { actorBranchId: BRANCH_A }),
      ManagerMembersEnquiriesNotFoundException,
    );

    const listDs = makeMockDb((sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('COUNT(*)')) return [{ total: 1 }];
      if (sql.includes('FROM public.admin_enquiries')) {
        return [{ id: ENQ_ID, branch_id: BRANCH_A, name: 'Riya', phone: '9876543210', preferred_shift: 'Morning', source: 'Walk-in', handled_by: 'Manager', status: 'NEW', lost_reason: null, notes: null, enquiry_date: '2026-12-21', converted_member_id: null, created_at: '2026-12-21T04:30:00Z' }];
      }
      return [];
    });
    await new ManagerMembersEnquiriesService(listDs.ds, repo).listEnquiries(LIB_ID, {}, { actorBranchId: BRANCH_A });
    assert.ok(listDs.calls.some((c) => c.sql.includes('FROM public.admin_enquiry_follow_ups') && c.sql.includes('AT TIME ZONE')));

    await assert.rejects(
      () => runEnqOp(async () => { throw Object.assign(new Error('dup'), { driverError: { code: '23505' } }); }),
      ManagerMembersEnquiriesConflictException,
    );
    await assert.rejects(
      () => runEnqOp(async () => { throw Object.assign(new Error('bad uuid'), { code: '22P02' }); }),
      ManagerMembersEnquiriesValidationException,
    );
    await assert.rejects(
      () => runEnqOp(async () => { throw new Error('boom'); }),
      ManagerMembersEnquiriesTransactionFailedException,
    );
  });
});
