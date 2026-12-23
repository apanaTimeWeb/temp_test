// RESPONSIBILITY: Behavioral unit tests for plans-pricing-catalog DTOs, domain models, mappers, RAG, and services (Rule 101).
// FLOW: node --test -> superadmin-plans-pricing-catalog-use-cases.test.ts -> verifies real behavior & fail-closed guards.

import test from 'node:test';
import assert from 'node:assert/strict';

import { PlanCreateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-dto/superadmin-plans-pricing-catalog-plan-create-request.dto.js';
import { PlanCatalogFilterSchema } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-dto/superadmin-plans-pricing-catalog-filter.dto.js';
import { SuperadminPlansPricingCatalogPricingPlanDomain } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-pricing-plan.domain.js';
import { buildPricingCatalogSummaryMetrics } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-read-model.domain.js';
import { mapPricingPlansToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-mappers/superadmin-plans-pricing-catalog-rag.mapper.js';
import { SuperadminPlansPricingCatalogPlanCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-plan-create.service.js';
import { createPlansPricingCatalogStandaloneHarness } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-tests/harness/plans-pricing-catalog.harness.js';
import { PLANS_PRICING_CATALOG_DETERMINISTIC_SEEDS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-tests/harness/plans-pricing-catalog.seed.js';
import { SUPERADMIN_PLANS_PRICING_CATALOG_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-tests/fixtures/superadmin-plans-pricing-catalog-mock-scenarios.js';

test('8-state mock scenario catalog defines all required canonical states', () => {
  const keys = Object.keys(SUPERADMIN_PLANS_PRICING_CATALOG_MOCK_SCENARIOS).sort();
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

test('DTO schema rejects unknown properties and invalid sort keys while accepting valid plan input', () => {
  const valid = PlanCreateRequestSchema.safeParse({
    name: 'Growth',
    currency: 'INR',
    monthlyMinor: '299900',
    halfYearlyMinor: null,
    yearlyMinor: null,
    branchLimit: 3,
    memberLimit: 1000,
    adminLimit: 2,
    staffLimit: 10,
  seatLimit: null,
  lockerLimit: null,
    smsCredits: 1000,
    whatsappCredits: 500,
    storageLimitBytes: '10737418240',
    apiAccess: true,
    exportAccess: true,
    advancedReports: true,
    freeTrial: true,
    trialDays: 14,
    backupPolicy: 'Daily',
    supportLevel: 'Priority',
    tierType: 'Professional',
    isPopular: true,
    active: true,
  });
  assert.equal(valid.success, true);

  const extraKey = PlanCreateRequestSchema.safeParse({ ...(valid.success ? valid.data : {}), injected: 'hack' });
  assert.equal(extraKey.success, false);

  const badSort = PlanCatalogFilterSchema.safeParse({ sortBy: 'passwordHash' });
  assert.equal(badSort.success, false);
});

test('domain cycle pricing and read-model KPI summary compute deterministic minor-unit totals', () => {
  const starter = new SuperadminPlansPricingCatalogPricingPlanDomain({
    ...PLANS_PRICING_CATALOG_DETERMINISTIC_SEEDS[0],
    halfYearlyMinor: null,
    yearlyMinor: null,
  });
  assert.equal(starter.resolveCycleMinorAmount('monthly'), '199900');
  assert.equal(starter.resolveCycleMinorAmount('half_yearly'), '1079460');
  assert.equal(starter.resolveCycleMinorAmount('annual'), '1999000');

  const kpis = buildPricingCatalogSummaryMetrics(PLANS_PRICING_CATALOG_DETERMINISTIC_SEEDS);
  assert.deepEqual(kpis, { totalPlans: 2, activePlans: 2, popularPlans: 1, trialEnabledPlans: 2 });
});

test('list query service supports canonical JSON envelope, RAG markdown projection, and rejects expired actor', async () => {
  const harness = createPlansPricingCatalogStandaloneHarness();
  const json = await harness.listQueryService.listJson(harness.actor, {});
  assert.equal(json.success, true);
  assert.equal(json.data.length, 2);
  assert.equal(json.meta.total, 2);

  const rag = await harness.listQueryService.listRag(harness.actor, {});
  assert.match(rag, /# Pricing Catalog Plans/);
  assert.match(rag, /Starter/);
  assert.match(rag, /Professional \(Popular\)/);
  assert.equal(mapPricingPlansToRagMarkdown([]).includes('No pricing plans'), true);

  await assert.rejects(
    harness.listQueryService.listJson({ ...harness.actor, expiresAtMs: Date.now() - 1000 }, {}),
    /expired/i,
  );
});

test('create service rejects invalid DTO before invoking command executor', async () => {
  const harness = createPlansPricingCatalogStandaloneHarness();
  let called = false;
  const service = new SuperadminPlansPricingCatalogPlanCreateService(harness.authService, {
    async create() {
      called = true;
      return {};
    },
  });
  await assert.rejects(
    service.execute(harness.actor, '11111111-1111-4111-8111-111111111111', { name: '' }),
    /validation/i,
  );
  assert.equal(called, false);
});
