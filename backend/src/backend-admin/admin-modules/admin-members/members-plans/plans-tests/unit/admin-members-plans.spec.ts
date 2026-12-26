// RESPONSIBILITY: Unit specification for admin-members-plans covering 8 states, RAG PII, locks, enum casts, audit/outbox, and PG error mapping.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { ADMINMEMBERSPLANS_8_STATES } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-tests/fixtures/admin-members-plans-8states.fixture.js';
import { createAdminMembersPlansHarness } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-tests/harness/admin-members-plans.harness.js';
import { mapAdminMembersPlansListToRag } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans-rag.mapper.js';
import {
  AdminMembersPlansMapper,
  escapePlanLikePattern,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans.mapper.js';
import { AdminMembersPlansRepository } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-repositories/admin-members-plans.repository.js';
import { AdminMembersPlansService } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-services/admin-members-plans.service.js';
import {
  AdminMembersPlansConflictException,
  AdminMembersPlansNotFoundException,
  AdminMembersPlansUnauthorizedException,
  AdminMembersPlansValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-exceptions/admin-members-plans.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const PLAN_ID = '22222222-2222-4222-8222-222222222222';
const RULES_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';

const samplePlanRow = {
  id: PLAN_ID,
  library_id: LIB_ID,
  name: 'Annual Pro',
  price_minor: '1200000',
  currency: 'INR',
  duration_label: '1 Year',
  duration_days: 365,
  features: ['Locker'],
  shift_rates_minor: { morning: 100000 },
  multi_shift_discount: '15',
  branch_applicability: 'North Campus',
  status: 'ACTIVE',
  subscribers: 12,
  created_at: '2026-12-01T00:00:00.000Z',
};

function makeDs(manager: EntityManager): DataSource {
  return {
    isInitialized: true,
    manager,
    transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager),
  } as unknown as DataSource;
}

describe('AdminMembersPlans unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINMEMBERSPLANS_8_STATES).length, 8);
    assert.equal(ADMINMEMBERSPLANS_8_STATES.empty.total, 0);
    const meta = createAdminMembersPlansHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips extended PII in RAG projection and preserves envelope', () => {
    const rag = mapAdminMembersPlansListToRag({
      success: true,
      data: [{ id: 'p-1', name: 'Annual Pro', email: 'x@y.com', phone: '9999999999', address: 'Hidden', dob: '2000-01-01', documents: [] }],
    }) as { format: string; data: Array<{ source: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.data[0].source, 'admin-members-plans');
    for (const k of ['email', 'phone', 'address', 'dob', 'documents']) {
      assert.equal(k in rag.data[0].metadata, false);
    }
    assert.equal(escapePlanLikePattern('Plan%_\\1'), 'Plan\\%\\_\\\\1');
  });

  it('uses explicit enum casts, ESCAPE, and deterministic sort in listPlans', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '4' }];
        return [samplePlanRow];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersPlansService(makeDs(manager), new AdminMembersPlansRepository());

    await assert.rejects(() => service.listPlans(undefined), AdminMembersPlansValidationException);
    const res = await service.listPlans(LIB_ID, 'ACTIVE', 2, 10, 'Plan%_1');
    assert.equal(res.meta?.total, 4);
    assert.equal(queries[0].sql.includes('admin_membership_plans_status_enum'), true);
    assert.equal(queries[0].sql.includes("ESCAPE '\\'"), true);
    assert.equal(queries[0].params.includes('%Plan\\%\\_1%'), true);
    assert.equal(queries[1].sql.includes('admin_members_status_enum'), true);
    assert.equal(queries[1].sql.includes('ORDER BY p.created_at DESC, p.id DESC'), true);
  });

  it('enforces 401, blank checks, shiftRatesMinor integer guard, audit, and outbox in createPlan', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.startsWith('INSERT INTO public.admin_membership_plans')) return [samplePlanRow];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersPlansService(makeDs(manager), new AdminMembersPlansRepository());

    await assert.rejects(() => service.createPlan(LIB_ID, {}), AdminMembersPlansUnauthorizedException);
    await assert.rejects(
      () => service.createPlan(LIB_ID, {
        name: 'Bad Rates', priceMinor: 1000, durationLabel: '1M', durationDays: 30, shiftRatesMinor: { morning: -5 },
      }, { actorId: ACTOR_ID }),
      AdminMembersPlansValidationException,
    );

    const res = await service.createPlan(LIB_ID, {
      name: 'Annual Pro', priceMinor: 1200000, durationLabel: '1 Year', durationDays: 365, shiftRatesMinor: { morning: 100000 },
    }, { actorId: ACTOR_ID, actorRole: 'ADMIN' });
    assert.equal(res.data.id, PLAN_ID);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.admin_membership_plans') && q.sql.includes('admin_membership_plans_status_enum')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.audit_logs')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.MEMBERS_PLANS.CREATED' && q.params[5] === 1), true);
  });

  it('enforces 401, FOR UPDATE lock, blank guard, audit, and outbox in updatePlan and deletePlan', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FOR UPDATE OF p')) return [samplePlanRow];
        if (sql.startsWith('UPDATE public.admin_membership_plans')) return [{ ...samplePlanRow, status: 'INACTIVE' }];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersPlansService(makeDs(manager), new AdminMembersPlansRepository());

    await assert.rejects(() => service.updatePlan(LIB_ID, PLAN_ID, { status: 'INACTIVE' }), AdminMembersPlansUnauthorizedException);
    await assert.rejects(() => service.deletePlan(LIB_ID, PLAN_ID), AdminMembersPlansUnauthorizedException);
    await assert.rejects(() => service.updatePlan(LIB_ID, PLAN_ID, { name: '   ' }, { actorId: ACTOR_ID }), AdminMembersPlansValidationException);

    const upd = await service.updatePlan(LIB_ID, PLAN_ID, { branchApplicability: 'North Campus', status: 'INACTIVE' }, { actorId: ACTOR_ID });
    assert.equal(upd.data.status, 'INACTIVE');
    const del = await service.deletePlan(LIB_ID, PLAN_ID, { actorId: ACTOR_ID });
    assert.equal(del.data.deleted, true);

    assert.equal(queries.filter((q) => q.sql.includes('FOR UPDATE OF p')).length, 2);
    assert.equal(queries.some((q) => q.sql.includes('admin_membership_plans_status_enum')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.MEMBERS_PLANS.UPDATED'), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.MEMBERS_PLANS.DELETED'), true);
    assert.equal(new AdminMembersPlansMapper().toDomain(samplePlanRow).subscribers, 12);

    const missingSvc = new AdminMembersPlansService(makeDs({ query: async () => [] } as unknown as EntityManager), new AdminMembersPlansRepository());
    await assert.rejects(() => missingSvc.deletePlan(LIB_ID, PLAN_ID, { actorId: ACTOR_ID }), AdminMembersPlansNotFoundException);
  });

  it('upserts pricing rules with 401, ON CONFLICT partial unique, audit, outbox, and maps PG error codes', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const rulesPayload = {
      shifts: [{ id: 's1', name: 'Morning', startTime: '06:00', endTime: '12:00', monthlyPrice: 800, hours: '6h', badge: 'Popular' }],
      durationTiers: [{ id: 't1', name: 'Monthly', months: 1, discountPercent: 0 }],
      lockerMonthlyFee: 200,
      reservedSeatMonthlyFee: 300,
      multiShiftDiscountPercent: 10,
      defaultRegistrationFee: 100,
      defaultSecurityDeposit: 500,
    };
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.startsWith('SELECT config')) return [];
        if (sql.startsWith('INSERT INTO public.admin_library_pricing_rules')) return [{ id: RULES_ID, config: rulesPayload }];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersPlansService(makeDs(manager), new AdminMembersPlansRepository());

    await assert.rejects(() => service.upsertPricingRules(LIB_ID, rulesPayload), AdminMembersPlansUnauthorizedException);
    const saved = await service.upsertPricingRules(LIB_ID, rulesPayload, { actorId: ACTOR_ID });
    assert.equal(saved.data.lockerMonthlyFee, 200);
    assert.equal(queries.some((q) => q.sql.includes('ON CONFLICT (library_id) WHERE deleted_at IS NULL')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.MEMBERS_PLANS.PRICING_RULES_UPDATED'), true);

    const dupSvc = new AdminMembersPlansService(makeDs({ query: async () => { throw { driverError: { code: '23505' } }; } } as unknown as EntityManager), new AdminMembersPlansRepository());
    await assert.rejects(() => dupSvc.listPlans(LIB_ID), (err: unknown) => {
      assert.ok(err instanceof AdminMembersPlansConflictException);
      assert.equal((err.getResponse() as { message: string }).message, 'A duplicate membership plan record already exists');
      return true;
    });

    const rulesDupSvc = new AdminMembersPlansService(makeDs({ query: async () => { throw { driverError: { code: '23505', constraint: 'UQ_admin_library_pricing_rules_library_id' } }; } } as unknown as EntityManager), new AdminMembersPlansRepository());
    await assert.rejects(() => rulesDupSvc.upsertPricingRules(LIB_ID, rulesPayload, { actorId: ACTOR_ID }), (err: unknown) => {
      assert.ok(err instanceof AdminMembersPlansConflictException);
      assert.equal((err.getResponse() as { message: string }).message, 'Pricing rules already exist for this library');
      return true;
    });

    await assert.rejects(() => dupSvc.listPlans(LIB_ID, undefined, 0, 10), AdminMembersPlansValidationException);
    await assert.rejects(() => dupSvc.listPlans(LIB_ID, undefined, 1, 999), AdminMembersPlansValidationException);

    const badNumSvc = new AdminMembersPlansService(makeDs({ query: async () => { throw { code: '22003' }; } } as unknown as EntityManager), new AdminMembersPlansRepository());
    await assert.rejects(() => badNumSvc.listPlans(LIB_ID), AdminMembersPlansValidationException);
  });

  it('computes tenant-scoped plan KPIs with optional branchId subscriber filter and integer counts', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        return [{ total_plans: '7', active_plans: '5', inactive_plans: '2', total_subscribers: '42' }];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersPlansService(makeDs(manager), new AdminMembersPlansRepository());

    await assert.rejects(() => service.getKpis(undefined), AdminMembersPlansValidationException);
    await assert.rejects(() => service.getKpis(LIB_ID, 'not-a-uuid'), AdminMembersPlansValidationException);

    const tenantRes = await service.getKpis(LIB_ID);
    assert.equal(tenantRes.message, 'ADMIN.MEMBERS_PLANS_KPIS_RETRIEVED');
    assert.deepEqual(tenantRes.data, { totalPlans: 7, activePlans: 5, inactivePlans: 2, totalSubscribers: 42 });
    assert.equal(queries[0].sql.includes('COUNT(*) FILTER'), true);
    assert.equal(queries[0].sql.includes('p.deleted_at IS NULL'), true);
    assert.equal(queries[0].sql.includes('am.branch_id = $2::uuid'), false);
    assert.deepEqual(queries[0].params, [LIB_ID]);

    const branchId = '55555555-5555-4555-8555-555555555555';
    const branchRes = await service.getKpis(LIB_ID, branchId);
    assert.equal(branchRes.statusCode, 200);
    assert.equal(queries[1].sql.includes('am.branch_id = $2::uuid'), true);
    assert.deepEqual(queries[1].params, [LIB_ID, branchId]);
  });

  it('keeps EN and HI message and error locale catalogs in 1:1 parity incl. KPIS_RETRIEVED', () => {
    const base = path.resolve(process.cwd(), 'src/backend-admin/admin-modules/admin-members/members-plans/plans-locales');
    const enMsg = JSON.parse(readFileSync(path.join(base, 'en/admin-members-plans-messages.json'), 'utf8')) as { ADMIN: Record<string, string> };
    const hiMsg = JSON.parse(readFileSync(path.join(base, 'hi/admin-members-plans-messages.json'), 'utf8')) as { ADMIN: Record<string, string> };
    const enErr = JSON.parse(readFileSync(path.join(base, 'en/admin-members-plans-errors.json'), 'utf8')) as { errors: { admin_members_plans: Record<string, string> } };
    const hiErr = JSON.parse(readFileSync(path.join(base, 'hi/admin-members-plans-errors.json'), 'utf8')) as { errors: { admin_members_plans: Record<string, string> } };
    assert.deepEqual(Object.keys(hiMsg.ADMIN).sort(), Object.keys(enMsg.ADMIN).sort());
    assert.equal(typeof enMsg.ADMIN.MEMBERS_PLANS_KPIS_RETRIEVED, 'string');
    assert.equal(typeof hiMsg.ADMIN.MEMBERS_PLANS_KPIS_RETRIEVED, 'string');
    assert.deepEqual(Object.keys(hiErr.errors.admin_members_plans).sort(), Object.keys(enErr.errors.admin_members_plans).sort());
  });
});
