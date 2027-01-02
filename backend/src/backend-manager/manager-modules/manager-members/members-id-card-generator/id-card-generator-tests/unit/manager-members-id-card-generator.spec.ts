// RESPONSIBILITY: Behavioral unit tests for members-id-card-generator (403, widths<=40, BigInt due, tenant date, audit, RAG).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  MANAGER_ID_CARD_ERRORS,
  MANAGER_ID_CARD_EVENTS,
  MANAGER_ID_CARD_LIMITS,
  MANAGER_ID_CARD_MESSAGES,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-constants/manager-members-id-card-generator.constants.js';
import {
  ManagerMembersIdCardConflictException,
  ManagerMembersIdCardDatabaseUnavailableException,
  ManagerMembersIdCardForbiddenException,
  ManagerMembersIdCardNotFoundException,
  ManagerMembersIdCardTransactionFailedException,
  ManagerMembersIdCardValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-exceptions/manager-members-id-card-generator.exceptions.js';
import {
  ManagerMembersIdCardGeneratorMapper,
  parseSafeIdCardMinor,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-mappers/manager-members-id-card-generator.mapper.js';
import { mapManagerMembersIdCardGeneratorListToRag } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-mappers/manager-members-id-card-generator-rag.mapper.js';
import { ManagerMembersIdCardGeneratorRepository } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-repositories/manager-members-id-card-generator.repository.js';
import {
  buildBoundedCardNumber,
  resolveScopedCardBranch,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-services/manager-members-id-card-generator-guard.helper.js';
import { ManagerMembersIdCardGeneratorService } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-services/manager-members-id-card-generator.service.js';
import { MANAGERMEMBERSIDCARDGENERATOR_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-tests/fixtures/manager-members-id-card-generator-8states.fixture.js';
import { createManagerMembersIdCardGeneratorHarness } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-tests/harness/manager-members-id-card-generator.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BRANCH_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const MEMBER_ID = '22222222-2222-4222-8222-222222222222';
const CARD_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';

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

describe('ManagerMembersIdCardGenerator unit suite', () => {
  it('provides 8 states, empty meta totalPages=0, bounded cardNumber<=40, BigInt minor parse, and dotted errors', () => {
    assert.equal(Object.keys(MANAGERMEMBERSIDCARDGENERATOR_8_STATES).length, 8);
    assert.equal(createManagerMembersIdCardGeneratorHarness().buildMeta(0, 1, 25).totalPages, 0);
    const longCard = buildBoundedCardNumber('VERY_LONG_MEMBER_CODE_1234567890_EXTRA', MEMBER_ID);
    assert.ok(longCard.length <= MANAGER_ID_CARD_LIMITS.CARD_NUMBER_MAX);
    assert.equal(parseSafeIdCardMinor('999999999999'), 999999999999);
    const emptyMapped = ManagerMembersIdCardGeneratorMapper.toCardDomain({
      id: CARD_ID, branch_id: BRANCH_A, member_id: MEMBER_ID, member_name: 'Riya', member_code: null,
      phone: null, shift_name: null, seat_code: null, card_number: 'CARD-1', qr_payload: 'idc1.a.b',
      template_code: 'STANDARD_QR', issued_date: '2026-12-21', expiry_date: null, print_count: 0, status: 'ACTIVE',
    });
    assert.equal(emptyMapped.shift, '');
    assert.equal(emptyMapped.seat, '');
    assert.equal(new ManagerMembersIdCardValidationException().errorCode, MANAGER_ID_CARD_ERRORS.VALIDATION_FAILED.errorCode);
    assert.equal(new ManagerMembersIdCardForbiddenException().getStatus(), 403);
    assert.equal(new ManagerMembersIdCardConflictException().getStatus(), 409);
    assert.equal(new ManagerMembersIdCardNotFoundException().getStatus(), 404);
    assert.equal(new ManagerMembersIdCardDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerMembersIdCardTransactionFailedException().getStatus(), 500);
    assert.match(MANAGER_ID_CARD_MESSAGES.GENERATED, /^MANAGER\.ID_CARD\./);
  });

  it('strips member, QR, and Wi-Fi PII while preserving RAG envelope', () => {
    const out = mapManagerMembersIdCardGeneratorListToRag({
      success: true, statusCode: 200, message: MANAGER_ID_CARD_MESSAGES.LISTED, requestId: 'req-1',
      data: [{
        id: CARD_ID, memberName: 'Riya', phone: '9876543210', smartId: 'SM-1',
        qrPayload: '{"secret":1}', wifiPassword: 'secret-wifi-password', libraryId: LIB_ID,
        cardNumber: 'CARD-SM1-ABC123', status: 'ACTIVE',
      }],
    }) as { format: string; success: boolean; data: Array<{ source: string; metadata: Record<string, unknown> }> };
    assert.equal(out.format, 'rag');
    assert.equal(out.success, true);
    assert.equal(out.data[0].source, 'manager-members-id-card-generator');
    for (const key of ['memberName', 'phone', 'smartId', 'qrPayload', 'wifiPassword', 'libraryId']) {
      assert.equal(key in out.data[0].metadata, false);
    }
    assert.equal(out.data[0].metadata.status, 'ACTIVE');
  });

  it('generates card with tenant businessDate, enum cast, audit_logs, and blocks cross-branch with 403', async () => {
    assert.throws(() => resolveScopedCardBranch(BRANCH_B, { actorBranchId: BRANCH_A }), ManagerMembersIdCardForbiddenException);
    const repo = new ManagerMembersIdCardGeneratorRepository();
    const { ds, calls } = makeMockDb((sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.admin_members')) {
        return [{ id: MEMBER_ID, branch_id: BRANCH_A, member_code: 'SM-1001', status: 'ACTIVE', expiry_date: '2027-01-20' }];
      }
      if (sql.includes('FROM public.manager_member_id_cards c')) {
        return [{
          id: CARD_ID, branch_id: BRANCH_A, member_id: MEMBER_ID, member_name: 'Riya', member_code: 'SM-1001',
          phone: '9876543210', shift_name: 'Morning', seat_code: 'A1', card_number: 'CARD-SM-1001-ABCDEF',
          qr_payload: 'idc1.abc.sig', template_code: 'STANDARD_QR', issued_date: '2026-12-21', expiry_date: '2027-01-20',
          print_count: 0, status: 'ACTIVE',
        }];
      }
      return [];
    });
    const service = new ManagerMembersIdCardGeneratorService(ds, repo);
    const res = await service.generateCard(
      LIB_ID, { memberId: MEMBER_ID, templateCode: '<b>STANDARD_QR</b>' },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID },
    );
    assert.equal(res.statusCode, 201);
    const revokeOld = calls.find((c) => c.sql.includes('UPDATE public.manager_member_id_cards') && c.sql.includes("'REVOKED'"));
    assert.ok(revokeOld, 'Expected prior active cards to be revoked on reissue');
    const ins = calls.find((c) => c.sql.includes('INSERT INTO public.manager_member_id_cards'));
    assert.ok(ins);
    assert.match(String(ins.params[5]), /^idc1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    assert.equal(String(ins.params[5]).includes(LIB_ID), false, 'QR token must not leak libraryId UUID');
    assert.equal(ins.params[6], 'STANDARD_QR');
    assert.equal(ins.params[7], '2026-12-21');
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params[2] === MANAGER_ID_CARD_EVENTS.GENERATED));

    await assert.rejects(
      () => service.generateCard(LIB_ID, { memberId: MEMBER_ID }, { actorId: ACTOR_ID, actorBranchId: BRANCH_B }),
      ManagerMembersIdCardForbiddenException,
    );

    const dsBlocked = makeMockDb((sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      return [{ id: MEMBER_ID, branch_id: BRANCH_A, member_code: 'SM-2', status: 'BLOCKED', expiry_date: '2027-01-20' }];
    });
    await assert.rejects(
      () => new ManagerMembersIdCardGeneratorService(dsBlocked.ds, repo).generateCard(LIB_ID, { memberId: MEMBER_ID }, { actorBranchId: BRANCH_A }),
      ManagerMembersIdCardConflictException,
    );

    const dsExpired = makeMockDb((sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      return [{ id: MEMBER_ID, branch_id: BRANCH_A, member_code: 'SM-3', status: 'ACTIVE', expiry_date: '2026-01-01' }];
    });
    await assert.rejects(
      () => new ManagerMembersIdCardGeneratorService(dsExpired.ds, repo).generateCard(LIB_ID, { memberId: MEMBER_ID }, { actorBranchId: BRANCH_A }),
      ManagerMembersIdCardConflictException,
    );
  });

  it('locks card FOR UPDATE on print increment, blocks REVOKED print (409), and rejects cross-branch print (403)', async () => {
    const repo = new ManagerMembersIdCardGeneratorRepository();
    const { ds, calls } = makeMockDb((sql) => {
      if (sql.includes('FOR UPDATE')) return [{ id: CARD_ID, branch_id: BRANCH_A, print_count: 2, status: 'ACTIVE', member_status: 'ACTIVE', member_expiry_date: '2027-01-20' }];
      if (sql.includes('FROM public.manager_member_id_cards c')) {
        return [{
          id: CARD_ID, branch_id: BRANCH_A, member_id: MEMBER_ID, member_name: 'Riya', member_code: 'SM-1001',
          phone: '9876543210', shift_name: 'Morning', seat_code: 'A1', card_number: 'CARD-SM-1001-ABCDEF',
          qr_payload: 'idc1.abc.sig', template_code: 'STANDARD_QR', issued_date: '2026-12-21', expiry_date: '2027-01-20',
          print_count: 3, status: 'ACTIVE',
        }];
      }
      return [];
    });
    const service = new ManagerMembersIdCardGeneratorService(ds, repo);
    const res = await service.recordPrint(LIB_ID, CARD_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, requestId: ACTOR_ID });
    assert.equal(res.data.printCount, 3);
    assert.ok(calls.some((c) => c.sql.includes('FOR UPDATE')));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params[2] === MANAGER_ID_CARD_EVENTS.PRINTED));
    assert.equal(calls.some((c) => c.sql.includes('revision = revision + 1')), false);

    const dsRevoked = makeMockDb(() => [{ id: CARD_ID, branch_id: BRANCH_A, print_count: 1, status: 'REVOKED' }]);
    await assert.rejects(
      () => new ManagerMembersIdCardGeneratorService(dsRevoked.ds, repo).recordPrint(LIB_ID, CARD_ID, { actorBranchId: BRANCH_A }),
      ManagerMembersIdCardConflictException,
    );

    await assert.rejects(
      () => service.recordPrint(LIB_ID, CARD_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_B }),
      ManagerMembersIdCardForbiddenException,
    );
  });
});
