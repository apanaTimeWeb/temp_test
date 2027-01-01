// RESPONSIBILITY: Unit specification covering 8 states, actor auth, phone regex fix, legacy enum mapping, row lock, audit, outbox, and RAG redaction.
// FLOW: node --test -> admin-members-blacklist.spec.ts -> service/repo/mapper assertions

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINMEMBERSBLACKLIST_8_STATES } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-tests/fixtures/admin-members-blacklist-8states.fixture.js';
import { createAdminMembersBlacklistHarness } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-tests/harness/admin-members-blacklist.harness.js';
import { mapAdminMembersBlacklistListToRag } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-mappers/admin-members-blacklist-rag.mapper.js';
import { escapeBlacklistLikePattern, formatBlacklistDateOnly, isValidBlacklistCalendarDate } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-mappers/admin-members-blacklist.mapper.js';
import { AdminMembersBlacklistRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-repositories/admin-members-blacklist.repository.js';
import { AdminMembersBlacklistService } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-services/admin-members-blacklist.service.js';
import {
  AdminMembersBlacklistConflictException,
  AdminMembersBlacklistNotFoundException,
  AdminMembersBlacklistTransactionFailedException,
  AdminMembersBlacklistUnauthorizedException,
  AdminMembersBlacklistValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-exceptions/admin-members-blacklist.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const ENTRY_ID = '33333333-3333-4333-8333-333333333333';
const MEMBER_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR_ID = '55555555-5555-4555-8555-555555555555';

function sampleEntry(overrides: Record<string, unknown> = {}) {
  return {
    id: ENTRY_ID, library_id: LIB_ID, member_id: MEMBER_ID, branch_id: BRANCH_ID, branch_name: 'Central Branch',
    student_name: 'Vikram Rajput', phone: '9876543210', reason: 'Gross misconduct',
    category: 'INDISCIPLINE_MISCONDUCT', ban_scope: 'BRANCH_SPECIFIC', ban_duration: 'TEMPORARY_30_DAYS',
    blacklisted_by: ACTOR_ID, blacklisted_on: '2026-12-16', previous_seat: 'A-04', status: 'BLACKLISTED',
    ban_valid_until: '2027-01-15', incident_date: '2026-12-15', incident_location: 'Reading Hall A',
    fir_ref_no: 'FIR-99', revoked_seat: true, revoked_locker: false, blocked_biometric: true,
    confiscated_deposit: false, incident_notes: null, pardon_reason: null, pardon_date: null, pardoned_by: null,
    created_at: new Date('2026-12-16T10:00:00Z'),
    ...overrides,
  };
}

function makeDs(queryFn: (sql: string, params?: unknown[]) => Promise<unknown>): DataSource {
  const manager = { query: queryFn } as unknown as EntityManager;
  return { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager) } as unknown as DataSource;
}

describe('AdminMembersBlacklist unit suite', () => {
  it('provides 8 canonical states, pagination harness, local date formatting, calendar check, and LIKE escaping', () => {
    assert.equal(Object.keys(ADMINMEMBERSBLACKLIST_8_STATES).length, 8);
    assert.equal(createAdminMembersBlacklistHarness().buildMeta(50, 2, 25).totalPages, 2);
    assert.equal(formatBlacklistDateOnly(new Date(2026, 11, 16, 0, 0, 0)), '2026-12-16');
    assert.equal(isValidBlacklistCalendarDate('2026-02-28'), true);
    assert.equal(isValidBlacklistCalendarDate('2026-02-29'), false);
    assert.equal(escapeBlacklistLikePattern('98%_\\'), '98\\%\\_\\\\');
  });

  it('strips PII keys including studentName, phone, blacklistedBy, pardonedBy, firRefNo, incidentNotes, incidentLocation, and snake_case variants in RAG', () => {
    const rag = mapAdminMembersBlacklistListToRag([
      {
        id: ENTRY_ID, studentName: 'Vikram', student_name: 'Vikram', phone: '999',
        blacklistedBy: ACTOR_ID, blacklisted_by: ACTOR_ID, pardonedBy: ACTOR_ID, pardoned_by: ACTOR_ID,
        firRefNo: 'FIR-1', fir_ref_no: 'FIR-2', incidentNotes: 'Private note', incident_notes: 'Private note 2',
        incidentLocation: 'Hall A', incident_location: 'Hall B', branchName: 'Main', branch_name: 'Main2',
        previousSeat: 'A-1', previous_seat: 'A-2', email: 'a@b.c',
      },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-members-blacklist');
    assert.equal(rag[0].title, 'admin-members-blacklist-0');
    for (const k of [
      'email', 'studentName', 'student_name', 'phone', 'blacklistedBy', 'blacklisted_by',
      'pardonedBy', 'pardoned_by', 'firRefNo', 'fir_ref_no', 'incidentNotes', 'incident_notes',
      'incidentLocation', 'incident_location', 'branchName', 'branch_name', 'previousSeat', 'previous_seat',
    ]) {
      assert.equal(k in rag[0].metadata, false);
    }
  });

  it('lists with ESCAPE backslash and deterministic id tiebreaker', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('COUNT(*)')) return [{ total: '1' }];
      return [sampleEntry()];
    });
    const service = new AdminMembersBlacklistService(ds, new AdminMembersBlacklistRepository());
    await assert.rejects(() => service.listEntries(undefined), AdminMembersBlacklistValidationException);
    const res = await service.listEntries(LIB_ID, BRANCH_ID, 'BLACKLISTED', 1, 20, '50%_ban');
    assert.equal(res.meta?.total, 1);
    assert.equal(calls.some((c) => c.sql.includes("ESCAPE '\\'") && c.sql.includes('ORDER BY bl.created_at DESC, bl.id DESC')), true);
    assert.equal(calls.some((c) => c.params.includes('%50\\%\\_ban%')), true);
  });

  it('enforces 401, maps legacy DISCIPLINE/TEMPORARY, fixes \\\\D regex, ignores spoofed blacklistedBy, and writes audit+outbox', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT id::text AS id FROM public.branches')) return [{ id: BRANCH_ID }];
      if (sql.includes('REGEXP_REPLACE')) return [{ id: MEMBER_ID }];
      if (sql.includes('FROM public.users')) return [{ display_name: 'Priya Admin' }];
      if (sql.startsWith('INSERT INTO public.admin_blacklist_entries')) return [[sampleEntry()], 1];
      return [];
    });
    const service = new AdminMembersBlacklistService(ds, new AdminMembersBlacklistRepository());
    await assert.rejects(() => service.createEntry(LIB_ID, { studentName: 'Vikram', phone: '9876543210', reason: 'Bad behavior' }), AdminMembersBlacklistUnauthorizedException);

    const created = await service.createEntry(
      LIB_ID,
      { branchId: BRANCH_ID, studentName: 'Vikram Rajput', phone: '+91 98765 43210', reason: 'Gross misconduct', category: 'DISCIPLINE', banDuration: 'TEMPORARY', blacklistedBy: 'spoofed' },
      { actorId: ACTOR_ID, actorRole: 'ADMIN' },
    );
    assert.equal(created.statusCode, 201);
    const regexCall = calls.find((c) => c.sql.includes('REGEXP_REPLACE'));
    assert.equal(regexCall?.sql.includes("'\\D'"), true);
    const insertCall = calls.find((c) => c.sql.startsWith('INSERT INTO public.admin_blacklist_entries'));
    assert.equal(insertCall?.params[7], 'INDISCIPLINE_MISCONDUCT');
    assert.equal(insertCall?.params[9], 'TEMPORARY_30_DAYS');
    assert.equal(insertCall?.params[10], 'Priya Admin');
    const blockMemberSql = calls.find((c) => c.sql.startsWith('UPDATE public.admin_members'))?.sql ?? '';
    assert.match(blockMemberSql, /status_changed_at\s*=\s*CASE WHEN status::text IS DISTINCT FROM 'BLOCKED' THEN clock_timestamp\(\) ELSE status_changed_at END/);
    assert.equal(calls.some((c) => c.sql.includes('public.admin_blacklist_entries.library_id')), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')), true);
    const createdOutbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params.includes('ADMIN.MEMBERS_BLACKLIST.BLACKLISTED'));
    assert.equal(createdOutbox?.params[5], 1);
    const createdPayload = JSON.parse(String(createdOutbox?.params[4])) as Record<string, unknown>;
    assert.equal(createdPayload.libraryId, LIB_ID);
    assert.deepEqual(createdPayload.tenantScope, { libraryId: LIB_ID, branchId: BRANCH_ID });
    assert.equal(createdPayload.eventName, 'ADMIN.MEMBERS_BLACKLIST.BLACKLISTED');
    assert.equal(createdPayload.eventVersion, 1);
    assert.equal(createdPayload.aggregateId, ENTRY_ID);
    assert.equal(createdPayload.actorId, ACTOR_ID);
    assert.equal(typeof createdPayload.occurredAt, 'string');
    assert.equal(typeof createdPayload.correlationId, 'string');
  });

  it('locks row FOR UPDATE, distinguishes 404 vs 409 on revoke, ignores spoofed pardonedBy, restores member, and maps PG errors', async () => {
    let scenario: 'missing' | 'revoked' | 'active' = 'missing';
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('FOR UPDATE OF bl')) {
        if (scenario === 'missing') return [];
        if (scenario === 'revoked') return [sampleEntry({ status: 'REVOKED' })];
        return [sampleEntry({ status: 'BLACKLISTED' })];
      }
      if (sql.includes('FROM public.users')) return [{ display_name: 'Priya Admin' }];
      if (sql.startsWith('UPDATE public.admin_blacklist_entries')) return [[sampleEntry({ status: 'REVOKED', pardon_reason: params[3], pardoned_by: params[4], pardon_date: '2026-12-20' })], 1];
      return [];
    });
    const service = new AdminMembersBlacklistService(ds, new AdminMembersBlacklistRepository());
    const actor = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

    await assert.rejects(() => service.revokeEntry(LIB_ID, ENTRY_ID, BRANCH_ID, {}, undefined), AdminMembersBlacklistUnauthorizedException);
    await assert.rejects(() => service.revokeEntry(LIB_ID, ENTRY_ID, BRANCH_ID, {}, actor), AdminMembersBlacklistNotFoundException);
    scenario = 'revoked';
    await assert.rejects(() => service.revokeEntry(LIB_ID, ENTRY_ID, BRANCH_ID, {}, actor), AdminMembersBlacklistConflictException);

    scenario = 'active';
    const revoked = await service.revokeEntry(LIB_ID, ENTRY_ID, BRANCH_ID, { pardonReason: 'Written apology', pardonedBy: 'spoofed' }, actor);
    assert.equal(revoked.data.status, 'REVOKED');
    assert.equal(revoked.data.pardonedBy, 'Priya Admin');
    const restoreMemberSql = calls.find((c) => c.sql.includes('UPDATE public.admin_members m'))?.sql ?? '';
    assert.match(restoreMemberSql, /status_changed_at\s*=\s*clock_timestamp\(\)/);
    assert.equal(calls.some((c) => c.sql.includes("THEN 'EXPIRED' ELSE 'ACTIVE' END")), true);
    const revokedOutbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params.includes('ADMIN.MEMBERS_BLACKLIST.REVOKED'));
    assert.ok(revokedOutbox);
    const revokedPayload = JSON.parse(String(revokedOutbox.params[4])) as Record<string, unknown>;
    assert.equal(revokedPayload.libraryId, LIB_ID);
    assert.deepEqual(revokedPayload.tenantScope, { libraryId: LIB_ID, branchId: BRANCH_ID });
    assert.equal(revokedPayload.eventName, 'ADMIN.MEMBERS_BLACKLIST.REVOKED');
    assert.equal(revokedPayload.eventVersion, 1);
    assert.equal(revokedPayload.aggregateId, ENTRY_ID);
    assert.equal(revokedPayload.actorId, ACTOR_ID);
    assert.equal(typeof revokedPayload.occurredAt, 'string');
    assert.equal(typeof revokedPayload.correlationId, 'string');

    const repo = new AdminMembersBlacklistRepository();
    await assert.rejects(() => new AdminMembersBlacklistService(makeDs(async () => { throw { code: '23505' }; }), repo).listEntries(LIB_ID), AdminMembersBlacklistConflictException);
    await assert.rejects(() => new AdminMembersBlacklistService(makeDs(async () => { throw { code: '22P02' }; }), repo).listEntries(LIB_ID), AdminMembersBlacklistValidationException);
    const otherService = new AdminMembersBlacklistService(makeDs(async () => { throw new Error('boom-secret-detail'); }), repo);
    const logged: string[] = [];
    const logger = (otherService as unknown as { logger: { error: (msg: string) => void } }).logger;
    const origError = logger.error;
    logger.error = (msg: string) => { logged.push(msg); };
    try {
      await assert.rejects(() => otherService.listEntries(LIB_ID), AdminMembersBlacklistTransactionFailedException);
    } finally {
      logger.error = origError;
    }
    assert.equal(logged.length, 1);
    assert.match(logged[0], /BLACKLIST_DB_ERROR name=Error pgCode=none/);
    assert.equal(logged[0].includes('boom-secret-detail'), false);
  });
});
