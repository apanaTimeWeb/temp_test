// RESPONSIBILITY: Behavioral unit tests for plans-promotions DTOs, domain models, mappers, RAG, and services (Rule 101).
// FLOW: node --test -> superadmin-plans-promotions-use-cases.test.ts -> verifies real behavior & fail-closed guards.

import test from 'node:test';
import assert from 'node:assert/strict';

import { PromotionCreateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-dto/superadmin-plans-promotions-promotion-create-request.dto.js';
import { PromotionFilterSchema } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-dto/superadmin-plans-promotions-filter.dto.js';
import { SuperadminPlansPromotionsPromotionDomain } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-promotion.domain.js';
import { buildPromotionsSummaryMetrics } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-read-model.domain.js';
import { mapPromotionsToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-mappers/superadmin-plans-promotions-rag.mapper.js';
import { SuperadminPlansPromotionsPromotionCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-promotion-create.service.js';
import { createPlansPromotionsStandaloneHarness } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-tests/harness/plans-promotions.harness.js';
import { PLANS_PROMOTIONS_DETERMINISTIC_SEEDS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-tests/harness/plans-promotions.seed.js';
import { SUPERADMIN_PLANS_PROMOTIONS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-tests/fixtures/superadmin-plans-promotions-mock-scenarios.js';

test('8-state mock scenario catalog defines all required canonical states', () => {
  const keys = Object.keys(SUPERADMIN_PLANS_PROMOTIONS_MOCK_SCENARIOS).sort();
  assert.deepEqual(keys, [
    'ACTIVE',
    'EMPTY',
    'FORBIDDEN',
    'NOT_FOUND',
    'SERVER_500',
    'TIMEOUT',
    'UNAUTHORIZED',
    'VALIDATION_ERROR',
  ]);
});

test('DTO schema uppercases promo code and rejects unknown properties or unallowlisted sort keys', () => {
  const valid = PromotionCreateRequestSchema.safeParse({
    code: 'save20',
    description: 'Save 20 percent',
    active: true,
    discountKind: 'PERCENT',
    discountAmountMinor: null,
    currency: null,
    discountPercent: '20.0000',
    expiresAt: '2027-12-31T23:59:59.000Z',
    maxUses: 100,
    applicablePlanIds: null,
  });
  assert.equal(valid.success, true);
  if (valid.success) assert.equal(valid.data.code, 'SAVE20');

  const extraKey = PromotionCreateRequestSchema.safeParse({ ...(valid.success ? valid.data : {}), evil: true });
  assert.equal(extraKey.success, false);

  const badSort = PromotionFilterSchema.safeParse({ sortBy: 'secret' });
  assert.equal(badSort.success, false);
});

test('domain lifecycle status and KPI aggregation derive Active vs Expired accurately', () => {
  const promo = new SuperadminPlansPromotionsPromotionDomain(PLANS_PROMOTIONS_DETERMINISTIC_SEEDS[0]);
  assert.equal(promo.deriveStatus(new Date('2026-06-01T00:00:00.000Z')), 'Active');
  assert.equal(promo.deriveStatus(new Date('2028-01-01T00:00:00.000Z')), 'Expired');

  const kpis = buildPromotionsSummaryMetrics(PLANS_PROMOTIONS_DETERMINISTIC_SEEDS);
  assert.deepEqual(kpis, { activeCount: 1, expiredCount: 1, totalUses: 62, totalMaxUses: 150 });
});

test('list query service supports canonical JSON envelope, RAG markdown projection, and rejects expired actor', async () => {
  const harness = createPlansPromotionsStandaloneHarness();
  const json = await harness.listQueryService.listJson(harness.actor, {});
  assert.equal(json.success, true);
  assert.equal(json.data.length, 2);
  assert.equal(json.meta.total, 2);

  const rag = await harness.listQueryService.listRag(harness.actor, {});
  assert.match(rag, /# SaaS Promotion Campaigns/);
  assert.match(rag, /LAUNCH20/);
  assert.equal(mapPromotionsToRagMarkdown([]).includes('No promotions matched'), true);

  await assert.rejects(
    harness.listQueryService.listJson({ ...harness.actor, expiresAtMs: Date.now() - 1000 }, {}),
    /expired/i,
  );
});

test('create service rejects invalid DTO before invoking command executor', async () => {
  const harness = createPlansPromotionsStandaloneHarness();
  let called = false;
  const service = new SuperadminPlansPromotionsPromotionCreateService(harness.authService, {
    async create() {
      called = true;
      return {};
    },
  });
  await assert.rejects(
    service.execute(harness.actor, '22222222-2222-4222-8222-222222222222', { code: 'x' }),
    /validation/i,
  );
  assert.equal(called, false);
});
