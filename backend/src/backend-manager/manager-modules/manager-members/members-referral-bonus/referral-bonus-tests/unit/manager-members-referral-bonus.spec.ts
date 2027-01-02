// RESPONSIBILITY: Behavioral unit tests for members-referral-bonus (403, BigInt balance, CSV formula escape, revision+1, audit, outbox, RAG).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS,
  MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS,
  MANAGER_MEMBERS_REFERRAL_BONUS_MESSAGES,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-constants/manager-members-referral-bonus.constants.js';
import {
  ManagerMembersReferralBonusConflictException,
  ManagerMembersReferralBonusDatabaseUnavailableException,
  ManagerMembersReferralBonusForbiddenException,
  ManagerMembersReferralBonusNotFoundException,
  ManagerMembersReferralBonusTransactionFailedException,
  ManagerMembersReferralBonusValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-exceptions/manager-members-referral-bonus.exceptions.js';
import { ManagerMembersReferralBonusMapper, minorToRoundedMajorBigInt } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-mappers/manager-members-referral-bonus.mapper.js';
import { mapManagerMembersReferralBonusListToRag } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-mappers/manager-members-referral-bonus-rag.mapper.js';
import { ManagerMembersReferralBonusRepository } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus.repository.js';
import {
  escapeRefCsvCell,
  resolveScopedRefBranch,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-services/manager-members-referral-bonus-guard.helper.js';
import { ManagerMembersReferralBonusService } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-services/manager-members-referral-bonus.service.js';
import { MANAGERMEMBERSREFERRALBONUS_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-tests/fixtures/manager-members-referral-bonus-8states.fixture.js';
import { createManagerMembersReferralBonusHarness } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-tests/harness/manager-members-referral-bonus.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BRANCH_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const MEMBER_ID = '22222222-2222-4222-8222-222222222222';
const REF_ID = '33333333-3333-4333-8333-333333333333';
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

describe('ManagerMembersReferralBonus unit suite', () => {
  it('validates 8 states, empty meta totalPages=0, BigInt rounding, formula-safe CSV, and dotted errors', () => {
    assert.equal(Object.keys(MANAGERMEMBERSREFERRALBONUS_8_STATES).length, 8);
    assert.equal(createManagerMembersReferralBonusHarness().buildMeta(0, 1, 25).totalPages, 0);
    assert.equal(minorToRoundedMajorBigInt('25050'), 251n);
    assert.equal(minorToRoundedMajorBigInt('1500', 'JPY'), 1500n);
    assert.equal(minorToRoundedMajorBigInt('1234', 'KWD'), 1n);
    assert.equal(escapeRefCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
    assert.equal(escapeRefCsvCell(' \uFEFF+1+1'), `"' \uFEFF+1+1"`);
    assert.throws(() => resolveScopedRefBranch(BRANCH_B, { actorBranchId: BRANCH_A }), ManagerMembersReferralBonusForbiddenException);
    assert.equal(new ManagerMembersReferralBonusValidationException().errorCode, MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.VALIDATION_FAILED.errorCode);
    assert.equal(new ManagerMembersReferralBonusForbiddenException().getStatus(), 403);
    assert.equal(new ManagerMembersReferralBonusConflictException().getStatus(), 409);
    assert.equal(new ManagerMembersReferralBonusNotFoundException().getStatus(), 404);
    assert.equal(new ManagerMembersReferralBonusDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerMembersReferralBonusTransactionFailedException().getStatus(), 500);
    assert.match(MANAGER_MEMBERS_REFERRAL_BONUS_MESSAGES.CREATED, /^MANAGER\.REFERRAL_BONUS\./);
  });

  it('strips referrer/referred PII and preserves RAG envelope', () => {
    const out = mapManagerMembersReferralBonusListToRag({
      success: true, statusCode: 200, message: MANAGER_MEMBERS_REFERRAL_BONUS_MESSAGES.LISTED, requestId: 'req-1',
      data: [{ id: REF_ID, referrer: 'Riya', referred: 'Kiran', libraryId: LIB_ID, status: 'Pending', bonusMinor: 50000 }],
    }) as { format: string; success: boolean; data: Array<{ source: string; metadata: Record<string, unknown> }> };
    assert.equal(out.format, 'rag');
    assert.equal(out.success, true);
    assert.equal(out.data[0].source, 'manager-members-referral-bonus');
    for (const k of ['referrer', 'referred', 'libraryId', 'email', 'phone']) {
      assert.equal(k in out.data[0].metadata, false);
    }
    assert.equal(out.data[0].metadata.status, 'Pending');
  });

  it('creates referral with revision+1, audit_logs, registered events, and blocks cross-branch 403 / BLOCKED / self / duplicate', async () => {
    const repo = new ManagerMembersReferralBonusRepository();
    const { ds, calls } = makeMockDb((sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
        return [{ id: MEMBER_ID, branch_id: BRANCH_A, name: 'Riya', currency: 'INR', status: 'ACTIVE' }];
      }
      if (sql.includes('FROM public.admin_referrals r') && sql.includes('jsonb_array_elements_text')) {
        return [];
      }
      if (sql.includes('FROM public.admin_referrals r') && sql.includes('LIMIT 1') && !sql.includes('latest_voucher_id')) {
        return [];
      }
      if (sql.includes('FROM public.admin_referrals r') && sql.includes('latest_voucher_id')) {
        return [{
          id: REF_ID, branch_id: BRANCH_A, referrer_member_id: MEMBER_ID, referrer_name: 'Riya',
          referred_member_names: ['Kiran'], bonus_earned_minor: '50000', redeemed_minor: '0',
          balance_minor: '50000', currency: 'INR', created_at: '2026-12-21T10:00:00Z',
          created_date: '2026-12-21', latest_mode: null, latest_notes: null,
        }];
      }
      return [];
    });
    const service = new ManagerMembersReferralBonusService(ds, repo);
    const res = await service.createReferralBonus(
      LIB_ID, { referrerMemberId: MEMBER_ID, referredMemberName: '<b>Kiran</b>', bonusMinor: 50000 },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID },
    );
    assert.equal(res.statusCode, 201);
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.admin_members') && c.sql.includes('revision = revision + 1')));
    const createLedger = calls.find((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(createLedger);
    assert.match(createLedger.sql, /branch_id,\s*source_type,\s*source_id,\s*entry_date/);
    assert.match(createLedger.sql, /'REFERRAL_BONUS'/);
    assert.equal(createLedger.params[6], BRANCH_A);
    assert.equal(createLedger.params[7], calls.find((c) => c.sql.includes('INSERT INTO public.admin_referrals'))?.params[0]);
    assert.equal(createLedger.params[8], '2026-12-21');
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')));
    const outboxTypes = calls.filter((c) => c.sql.includes('INSERT INTO public.outbox_events')).map((c) => c.params[2]);
    assert.deepEqual(outboxTypes, [MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS.CREATED, MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS.MEMBER_UPDATED]);

    await assert.rejects(
      () => service.createReferralBonus(LIB_ID, { referrerMemberId: MEMBER_ID, referredMemberName: 'Kiran', bonusMinor: 50000 }, { actorId: ACTOR_ID, actorBranchId: BRANCH_B }),
      ManagerMembersReferralBonusForbiddenException,
    );

    // Self-referral blocked (UUID match & name match)
    await assert.rejects(
      () => service.createReferralBonus(LIB_ID, { referrerMemberId: MEMBER_ID, referredMemberId: MEMBER_ID, referredMemberName: 'Riya', bonusMinor: 50000 }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A }),
      ManagerMembersReferralBonusConflictException,
    );
    await assert.rejects(
      () => service.createReferralBonus(LIB_ID, { referrerMemberId: MEMBER_ID, referredMemberName: 'riya', bonusMinor: 50000 }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A }),
      ManagerMembersReferralBonusConflictException,
    );

    // BLOCKED referrer rejected with 409
    const blockedDb = makeMockDb((sql) =>
      sql.includes('FOR UPDATE') ? [{ id: MEMBER_ID, branch_id: BRANCH_A, name: 'Riya', currency: 'INR', status: 'BLOCKED' }] : [],
    );
    await assert.rejects(
      () => new ManagerMembersReferralBonusService(blockedDb.ds, repo).createReferralBonus(LIB_ID, { referrerMemberId: MEMBER_ID, referredMemberName: 'New Friend', bonusMinor: 50000 }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A }),
      ManagerMembersReferralBonusConflictException,
    );

    // Duplicate referral rejected with 409
    const dupDb = makeMockDb((sql) => {
      if (sql.includes('FOR UPDATE')) return [{ id: MEMBER_ID, branch_id: BRANCH_A, name: 'Riya', currency: 'INR', status: 'ACTIVE' }];
      if (sql.includes('jsonb_array_elements_text')) return [{ ok: 1 }];
      return [];
    });
    await assert.rejects(
      () => new ManagerMembersReferralBonusService(dupDb.ds, repo).createReferralBonus(LIB_ID, { referrerMemberId: MEMBER_ID, referredMemberName: 'Kiran', bonusMinor: 50000 }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A }),
      ManagerMembersReferralBonusConflictException,
    );
  });

  it('approves referral with balanced payout journal, strict payout mode, voucher reversal, and exact DB-derived mapper', async () => {
    const repo = new ManagerMembersReferralBonusRepository();
    const { ds, calls } = makeMockDb((sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.admin_referrals') && sql.includes('FOR UPDATE')) {
        return [{ id: REF_ID, branch_id: BRANCH_A, redeemed_minor: '0', balance_minor: '50000', currency: 'INR' }];
      }
      if (sql.includes('FROM public.admin_staff s')) {
        return [{ display_name: 'Priya Manager' }];
      }
      if (sql.includes('FROM public.admin_referrals r') && sql.includes('LIMIT 1') && !sql.includes('latest_voucher_id')) {
        return [];
      }
      if (sql.includes('FROM public.admin_referrals r') && sql.includes('latest_voucher_id')) {
        return [{
          id: REF_ID, branch_id: BRANCH_A, referrer_member_id: MEMBER_ID, referrer_name: 'Riya',
          referred_member_names: ['Kiran'], bonus_earned_minor: '50050', redeemed_minor: '20000',
          balance_minor: '30050', currency: 'INR', created_at: '2026-12-21T23:30:00Z',
          created_date: '2026-12-22', latest_voucher_id: ACTOR_ID, latest_mode: 'CASH_UPI', latest_notes: 'NOT adjusted in renewal',
        }];
      }
      return [];
    });
    const service = new ManagerMembersReferralBonusService(ds, repo);
    const approved = await service.approveReferralBonus(
      LIB_ID, REF_ID, { redeemAmountMinor: 20000, method: 'UPI', notes: 'Partial UPI' },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_A, requestId: ACTOR_ID },
    );
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.admin_referrals') && c.sql.includes('revision = revision + 1')));
    assert.ok(calls.some((c) => c.sql.includes('admin_referral_payout_vouchers_mode_enum')));
    const voucherIns = calls.find((c) => c.sql.includes('INSERT INTO public.admin_referral_payout_vouchers'));
    assert.equal(voucherIns?.params[7], 'Priya Manager');
    // Balanced payout journal posted in same tx (B01)
    const payoutLedger = calls.find((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(payoutLedger);
    assert.equal(payoutLedger.params[9], 'REFERRAL_PAYOUT_VOUCHER');
    assert.equal(payoutLedger.params[10], 'MEMBER_REFERRAL_LIABILITY');
    assert.equal(payoutLedger.params[11], 'CASH_RECEIPTS');
    // Mapper derives Partial strictly from DB (ignores "NOT adjusted in renewal") and preserves paise (B06)
    assert.equal(approved.data.status, 'Partial');
    assert.equal(approved.data.bonus, '₹500.50');
    assert.equal(approved.data.date, '2026-12-22');
    const pendingDomain = ManagerMembersReferralBonusMapper.toDomain({
      id: REF_ID, branch_id: BRANCH_A, referrer_member_id: MEMBER_ID, referrer_name: 'Riya',
      referred_member_names: ['Kiran'], bonus_earned_minor: '50000', redeemed_minor: '0', balance_minor: '50000',
      currency: 'INR', created_at: '2026-12-21T10:00:00Z', latest_mode: null, latest_notes: null,
    });
    assert.equal(pendingDomain.status, 'Pending');
    assert.equal(pendingDomain.method, '—');

    const ev = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(ev?.params[2], MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS.VOUCHER_ISSUED);

    // Invalid payout method rejected (B03)
    await assert.rejects(
      () => service.approveReferralBonus(LIB_ID, REF_ID, { redeemAmountMinor: 10000, method: 'CRYPTO' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A }),
      ManagerMembersReferralBonusValidationException,
    );
    await assert.rejects(
      () => service.approveReferralBonus(LIB_ID, REF_ID, { redeemAmountMinor: 99999 }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A }),
      ManagerMembersReferralBonusValidationException,
    );

    // Voucher reversal posts reversing journal (B03)
    const revDb = makeMockDb((sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-22' }];
      if (sql.includes('FROM public.admin_referrals') && sql.includes('FOR UPDATE')) return [{ id: REF_ID, branch_id: BRANCH_A, referrer_member_id: MEMBER_ID, currency: 'INR' }];
      if (sql.includes('FROM public.admin_referral_payout_vouchers') && sql.includes('FOR UPDATE')) return [{ id: ACTOR_ID, amount_minor: '20000', currency: 'INR' }];
      if (sql.includes('FROM public.admin_referrals r') && sql.includes('LIMIT 1') && !sql.includes('latest_voucher_id')) {
        return [];
      }
      if (sql.includes('FROM public.admin_referrals r') && sql.includes('latest_voucher_id')) {
        return [{
          id: REF_ID, branch_id: BRANCH_A, referrer_member_id: MEMBER_ID, referrer_name: 'Riya',
          referred_member_names: ['Kiran'], bonus_earned_minor: '50000', redeemed_minor: '0',
          balance_minor: '50000', currency: 'INR', created_at: '2026-12-21T10:00:00Z',
          latest_voucher_id: null, latest_mode: null, latest_notes: null,
        }];
      }
      return [];
    });
    const revRes = await new ManagerMembersReferralBonusService(revDb.ds, repo).reverseReferralVoucher(LIB_ID, REF_ID, ACTOR_ID, 'Duplicate voucher', { actorId: ACTOR_ID, actorBranchId: BRANCH_A });
    assert.equal(revRes.data.status, 'Pending');
    const revLedger = revDb.calls.find((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(revLedger);
    assert.equal(revLedger.params[9], 'REFERRAL_PAYOUT_REVERSAL');
    assert.equal(revLedger.params[10], 'REFERRAL_VOUCHER_PAYOUT');
    assert.equal(revLedger.params[11], 'MEMBER_REFERRAL_LIABILITY');
    const restoredPts = revDb.calls.find((c) => c.sql.includes('UPDATE public.admin_members') && c.sql.includes('COALESCE(referral_points, 0) +'));
    assert.ok(restoredPts, 'Expected referral_points restoration on voucher reversal');
    assert.equal(restoredPts.params[2], '200');
  });

  it('emits registered FINANCE.REFERRAL.DELETED outbox event on deleteReferralBonus', async () => {
    const repo = new ManagerMembersReferralBonusRepository();
    const { ds, calls } = makeMockDb((sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.admin_referrals') && sql.includes('FOR UPDATE')) {
        return [{ id: REF_ID, branch_id: BRANCH_A, referrer_member_id: MEMBER_ID, bonus_text: '50000', redeemed_text: '0', currency: 'INR' }];
      }
      return [];
    });
    const service = new ManagerMembersReferralBonusService(ds, repo);
    const out = await service.deleteReferralBonus(LIB_ID, REF_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, requestId: ACTOR_ID });
    assert.equal(out.data.deleted, true);
    const revLedger = calls.find((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(revLedger);
    assert.match(revLedger.sql, /branch_id,\s*source_type,\s*source_id,\s*entry_date/);
    assert.match(revLedger.sql, /'REFERRAL_BONUS_REVERSAL'/);
    assert.equal(revLedger.params[6], BRANCH_A);
    assert.equal(revLedger.params[7], REF_ID);
    assert.equal(revLedger.params[8], '2026-12-21');
    const ev = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(ev?.params[2], MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS.DELETED);
    const audit = calls.find((c) => c.sql.includes('INSERT INTO public.audit_logs'));
    assert.ok(audit?.sql.includes("'admin_referrals'"));

    const transferred = makeMockDb(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('COUNT(*)::int AS total')) return [{ total: 1 }];
      return [{ id: REF_ID, branch_id: BRANCH_A, referrer_member_id: MEMBER_ID, referrer_name: 'Riya', referred_member_names: ['Kiran'], bonus_earned_minor: '50000', redeemed_minor: '0', balance_minor: '50000', currency: 'INR', created_at: '2026-12-21T10:00:00Z', latest_mode: null, latest_notes: null }];
    });
    const listSvc = new ManagerMembersReferralBonusService(transferred.ds, repo);
    const listed = await listSvc.listReferrals(LIB_ID, {}, { actorId: ACTOR_ID, actorBranchId: BRANCH_A });
    assert.equal(listed.data.length, 1);
    const listSql = transferred.calls.find((c) => c.sql.includes('SELECT') && c.sql.includes('FROM public.admin_referrals r'))?.sql ?? '';
    assert.ok(listSql.includes('LEFT JOIN public.admin_members m'));
    assert.equal(listSql.includes('m.branch_id = r.branch_id'), false);
    assert.equal(listSql.includes('v.branch_id = r.branch_id'), false);

    const hasVoucher = makeMockDb(async (sql) => (sql.includes('FOR UPDATE') ? [{ id: REF_ID, branch_id: BRANCH_A, has_vouchers: true }] : []));
    await assert.rejects(
      () => new ManagerMembersReferralBonusService(hasVoucher.ds, repo).deleteReferralBonus(LIB_ID, REF_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A }),
      ManagerMembersReferralBonusValidationException,
    );
  });

  it('persists plannedMethod on createReferralBonus and exposes display fallback in mapper', async () => {
    const repo = new ManagerMembersReferralBonusRepository();
    const { ds, calls } = makeMockDb((sql) => {
      if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
        return [{ id: MEMBER_ID, branch_id: BRANCH_A, currency: 'INR', status: 'ACTIVE' }];
      }
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-27' }];
      if (sql.includes('FROM public.admin_referrals r') && sql.includes('LIMIT 1') && !sql.includes('latest_voucher_id')) {
        return [];
      }
      if (sql.includes('FROM public.admin_referrals r') && sql.includes('latest_voucher_id')) {
        return [{
          id: REF_ID, branch_id: BRANCH_A, referrer_member_id: MEMBER_ID, referrer_name: 'Riya',
          referred_member_names: ['Kiran'], bonus_earned_minor: '25000', redeemed_minor: '0',
          balance_minor: '25000', currency: 'INR', created_at: '2026-12-27T10:00:00Z',
          planned_method: 'CASH_UPI', latest_voucher_id: null, latest_mode: null, latest_notes: null,
        }];
      }
      return [];
    });
    const res = await new ManagerMembersReferralBonusService(ds, repo).createReferralBonus(
      LIB_ID,
      { referrerMemberId: MEMBER_ID, referredMemberName: 'Kiran', bonusMinor: 25000, plannedMethod: 'CASH_UPI' },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_A },
    );
    const ins = calls.find((c) => c.sql.includes('INSERT INTO public.admin_referrals'));
    assert.equal(ins?.params[7], 'CASH_UPI');
    assert.equal(res.data.plannedMethod, 'CASH_UPI');
    assert.equal(res.data.method, 'UPI Cash');
  });
});
