// RESPONSIBILITY: Unit specification covering 8 states, tenant isolation, anonymous privacy, RAG PII redaction, actor spoofing defense, and audit/outbox.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DataSource, EntityManager } from 'typeorm';

import {
  ADMIN_COMMUNICATION_COMPLAINTS_EVENTS,
  ADMIN_COMMUNICATION_COMPLAINTS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-constants/admin-communication-complaints.constants.js';
import {
  AdminCommunicationComplaintsConflictException,
  AdminCommunicationComplaintsNotFoundException,
  AdminCommunicationComplaintsTransactionFailedException,
  AdminCommunicationComplaintsUnauthorizedException,
  AdminCommunicationComplaintsValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-exceptions/admin-communication-complaints.exceptions.js';
import { escapeLikePattern, mapAdminComplaintRow } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-mappers/admin-communication-complaints.mapper.js';
import { mapAdminCommunicationComplaintsListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-mappers/admin-communication-complaints-rag.mapper.js';
import { AdminCommunicationComplaintsRepository } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-repositories/admin-communication-complaints.repository.js';
import { AdminCommunicationComplaintsService } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-services/admin-communication-complaints.service.js';
import { ADMINCOMMUNICATIONCOMPLAINTS_8_STATES } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-tests/fixtures/admin-communication-complaints-8states.fixture.js';
import { createAdminCommunicationComplaintsHarness } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-tests/harness/admin-communication-complaints.harness.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const COMPLAINT_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: COMPLAINT_ID,
    library_id: LIBRARY_ID,
    branch_id: BRANCH_ID,
    branch_name: 'Main Center',
    member_id: null,
    anonymous: false,
    subject: 'AC Issue',
    description: 'Filter needs cleaning',
    status: 'OPEN',
    priority: 'URGENT',
    category: 'HVAC',
    is_escalated_to_hq: false,
    seat_number: 'A-12',
    student_name: 'Rahul Sharma',
    student_phone: '9876543210',
    resolved_by: null,
    resolved_date: null,
    resolved_note: null,
    created_at: '2026-12-15T10:00:00.000Z',
    updated_at: '2026-12-15T10:00:00.000Z',
    ...overrides,
  };
}

describe('AdminCommunicationComplaints unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINCOMMUNICATIONCOMPLAINTS_8_STATES).length, 8);
    assert.equal(ADMINCOMMUNICATIONCOMPLAINTS_8_STATES.empty.total, 0);
    const meta = createAdminCommunicationComplaintsHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('masks anonymous identity in domain mapper and strips PII in ?format=rag', () => {
    const anon = mapAdminComplaintRow(makeRow({ anonymous: true, member_id: ACTOR_ID, student_name: 'Hidden', student_phone: '99999' }));
    assert.equal(anon.memberId, null);
    assert.equal(anon.studentName, null);
    assert.equal(anon.studentPhone, null);
    // Regression: local-midnight PG DATE object must preserve local calendar day without UTC day shift
    const pgLocalDate = new Date(2026, 11, 20);
    assert.equal(mapAdminComplaintRow(makeRow({ resolved_date: pgLocalDate })).resolvedDate, '2026-12-20');

    const rag = mapAdminCommunicationComplaintsListToRag([
      { ...ADMINCOMMUNICATIONCOMPLAINTS_8_STATES.populated.items[0], studentName: 'Rahul', studentPhone: '98765', memberId: ACTOR_ID, resolvedBy: ACTOR_ID },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-communication-complaints');
    for (const k of ['email', 'studentName', 'studentPhone', 'memberId', 'resolvedBy']) {
      assert.equal(k in rag[0].metadata, false);
    }
    assert.equal(escapeLikePattern('50%_\\x'), '50\\%\\_\\\\x');
  });

  it('fails closed on invalid libraryId, escapes search wildcards, guards anonymous search, and sorts deterministically', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 18 }];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminCommunicationComplaintsService({ isInitialized: true, manager } as unknown as DataSource, new AdminCommunicationComplaintsRepository());

    await assert.rejects(() => service.listComplaints(undefined), (e: unknown) => e instanceof AdminCommunicationComplaintsValidationException);

    const res = await service.listComplaints(LIBRARY_ID, BRANCH_ID, 'OPEN', 'HIGH', 'true', 2, 10, '50%_WiFi');
    assert.equal(res.meta?.total, 18);
    assert.equal(calls[0]?.params?.[0], LIBRARY_ID);
    assert.equal(calls[0]?.params?.[1], BRANCH_ID);
    assert.equal(calls[0]?.params?.[5], '%50\\%\\_WiFi%');
    assert.ok(calls[0]?.sql.includes('NOT c.anonymous'));
    assert.ok(calls[1]?.sql.includes("ESCAPE '\\'"));
    assert.ok(calls[1]?.sql.includes('ORDER BY c.created_at DESC, c.id DESC'));
  });

  it('creates complaint with qualified RETURNING, nulls anonymous fields, writes audit_logs + outbox_events, and requires auth actor', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('INSERT INTO public.admin_complaints')) return [makeRow({ anonymous: true, student_name: null, student_phone: null })];
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
    const service = new AdminCommunicationComplaintsService(ds, new AdminCommunicationComplaintsRepository());

    await assert.rejects(
      () => service.createComplaint(LIBRARY_ID, { branchId: BRANCH_ID, subject: 'AC', description: 'Issue' }),
      (e: unknown) => e instanceof AdminCommunicationComplaintsUnauthorizedException,
    );

    const created = await service.createComplaint(
      LIBRARY_ID,
      { branchId: BRANCH_ID, subject: 'AC Issue', description: 'Filter needs cleaning', anonymous: true, studentName: 'Must Hide', studentPhone: '99999', memberId: ACTOR_ID },
      ACTOR,
    );
    assert.equal(created.message, ADMIN_COMMUNICATION_COMPLAINTS_MESSAGES.CREATED);
    assert.equal(created.data.studentName, null);
    assert.equal(created.data.studentPhone, null);
    assert.equal(created.data.memberId, null);

    const insertCall = calls.find((c) => c.sql.includes('INSERT INTO public.admin_complaints'));
    assert.ok(insertCall?.sql.includes('b.library_id = public.admin_complaints.library_id'));
    assert.ok(insertCall?.sql.includes('b.id = public.admin_complaints.branch_id'));
    assert.equal(insertCall?.params?.[2], null);
    assert.equal(insertCall?.params?.[9], null);
    assert.equal(insertCall?.params?.[10], null);
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs') && c.params?.[4] === ADMIN_COMMUNICATION_COMPLAINTS_EVENTS.SUBMITTED));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params?.[2] === ADMIN_COMMUNICATION_COMPLAINTS_EVENTS.SUBMITTED));
  });

  it('ignores spoofed dto.resolvedBy, uses FOR UPDATE + tenant-tz resolved_date, clears on reopen, and handles errors safely', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FOR UPDATE OF c')) return [makeRow({ status: 'OPEN' })];
        if (sql.includes('UPDATE public.admin_complaints')) return [makeRow({ status: 'RESOLVED', resolved_by: ACTOR_ID, resolved_date: '2026-12-20' })];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
    const service = new AdminCommunicationComplaintsService(ds, new AdminCommunicationComplaintsRepository());

    const resolved = await service.updateStatus(
      LIBRARY_ID,
      COMPLAINT_ID,
      { status: 'RESOLVED', resolvedBy: 'SPOOFED_USER', resolvedNote: 'Done' },
      BRANCH_ID,
      ACTOR,
    );
    assert.equal(resolved.data.resolvedBy, ACTOR_ID);
    const updateCall = calls.find((c) => c.sql.includes('UPDATE public.admin_complaints'));
    assert.ok(updateCall?.sql.includes('public.libraries'));
    assert.ok(updateCall?.sql.includes('l.deleted_at IS NULL'));
    assert.ok(updateCall?.sql.includes('$4::text'));
    assert.equal(updateCall?.sql.includes("'Asia/Kolkata'"), false);
    assert.ok(updateCall?.sql.includes('b.library_id = public.admin_complaints.library_id'));
    assert.equal(updateCall?.params?.[3], 'Asia/Kolkata');
    assert.equal(updateCall?.params?.[4], ACTOR_ID);
    assert.ok(calls.some((c) => c.sql.includes('FOR UPDATE OF c')));
    const statusAudit = calls.find((c) => c.sql.includes('INSERT INTO public.audit_logs'));
    assert.ok(statusAudit?.sql.includes("'admin_complaints'"));
    assert.ok(statusAudit?.sql.includes('detail'));
    const statusOutbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    const statusEnvelope = JSON.parse(String(statusOutbox?.params?.[4] ?? '{}')) as Record<string, unknown>;
    assert.equal(statusEnvelope.eventName, ADMIN_COMMUNICATION_COMPLAINTS_EVENTS.STATUS_UPDATED);
    assert.equal(statusEnvelope.actorId, ACTOR_ID);
    assert.equal(typeof statusEnvelope.occurredAt, 'string');
    assert.equal((statusEnvelope.tenantScope as Record<string, unknown>)?.libraryId, LIBRARY_ID);
    const oldAuditVal = JSON.parse(String(statusAudit?.params?.[7] ?? '{}')) as Record<string, unknown>;
    assert.ok('resolvedBy' in oldAuditVal && 'resolvedDate' in oldAuditVal && 'resolvedNote' in oldAuditVal);

    calls.length = 0;
    await service.updateStatus(LIBRARY_ID, COMPLAINT_ID, { status: 'OPEN' }, BRANCH_ID, ACTOR);
    const reopenCall = calls.find((c) => c.sql.includes('UPDATE public.admin_complaints'));
    assert.ok(reopenCall?.sql.includes('resolved_date = NULL, resolved_by = NULL'));
    assert.ok(reopenCall?.sql.includes('resolved_note = $'));

    const resolvedDs = {
      isInitialized: true,
      manager: { query: async (sql: string) => (sql.includes('FOR UPDATE OF c') ? [makeRow({ status: 'RESOLVED' })] : []) },
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(resolvedDs.manager),
    } as unknown as DataSource;
    await assert.rejects(
      () => new AdminCommunicationComplaintsService(resolvedDs, new AdminCommunicationComplaintsRepository()).updateStatus(LIBRARY_ID, COMPLAINT_ID, { status: 'RESOLVED', resolvedNote: 'Overwrite' }, BRANCH_ID, ACTOR),
      (e: unknown) => e instanceof AdminCommunicationComplaintsConflictException,
    );

    const missingDs = { isInitialized: true, manager: { query: async () => [] }, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(missingDs.manager) } as unknown as DataSource;
    await assert.rejects(
      () => new AdminCommunicationComplaintsService(missingDs, new AdminCommunicationComplaintsRepository()).updateStatus(LIBRARY_ID, COMPLAINT_ID, { status: 'IN_PROGRESS' }, BRANCH_ID, ACTOR),
      (e: unknown) => e instanceof AdminCommunicationComplaintsNotFoundException,
    );

    const failDs = { isInitialized: true, manager: { query: async () => { throw new Error('raw sql secret'); } } } as unknown as DataSource;
    await assert.rejects(
      () => new AdminCommunicationComplaintsService(failDs, new AdminCommunicationComplaintsRepository()).listComplaints(LIBRARY_ID),
      (e: unknown) => e instanceof AdminCommunicationComplaintsTransactionFailedException && !e.message.includes('raw sql'),
    );

    const badMemberDs = {
      isInitialized: true,
      manager: {
        query: async (sql: string) => {
          if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
          if (sql.includes('FROM public.admin_members')) return [];
          return [];
        },
      },
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(badMemberDs.manager),
    } as unknown as DataSource;
    await assert.rejects(
      () => new AdminCommunicationComplaintsService(badMemberDs, new AdminCommunicationComplaintsRepository()).createComplaint(
        LIBRARY_ID,
        { branchId: BRANCH_ID, memberId: ACTOR_ID, subject: 'AC Issue', description: 'Needs cooling' },
        ACTOR,
      ),
      (e: unknown) => e instanceof AdminCommunicationComplaintsNotFoundException,
    );
  });
});
