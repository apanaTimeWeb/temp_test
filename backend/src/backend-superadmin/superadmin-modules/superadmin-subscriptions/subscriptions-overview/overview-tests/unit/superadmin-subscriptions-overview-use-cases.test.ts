// RESPONSIBILITY: Behavioral unit tests for subscriptions-overview using explicit repository/port doubles and fail-closed DB checks.

import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateSync } from 'class-validator';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-events.constants.js';
import { SuperadminSubscriptionsOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-controllers/superadmin-subscriptions-overview-query.controller.js';
import { SuperadminSubscriptionsOverviewFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-filter.dto.js';
import { SuperadminSubscriptionsOverviewSubscriptionCreateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-create-request.dto.js';
import {
  SuperadminSubscriptionsOverviewConflictException,
  SuperadminSubscriptionsOverviewInternalException,
  SuperadminSubscriptionsOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import { SuperadminSubscriptionsOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-rag.mapper.js';
import { SuperadminSubscriptionsOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-response.mapper.js';
import {
  buildOverviewFilterClause,
  escapeLikePattern,
  mapOverviewPgError,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.helpers.js';
import { SuperadminSubscriptionsOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.js';
import { OVERVIEW_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-tests/fixtures/superadmin-subscriptions-overview-mock-scenarios.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';
import { SuperadminSubscriptionsOverviewOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-orchestrator.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionActionService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-action.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-create.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionHistoryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-history.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-list-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-update.service.js';
import type {
  CoreAuditPort,
  CoreIdempotencyPort,
  CoreOutboxPort,
  OverviewQueryStoragePort,
  SuperadminActorContext,
  SuperadminSubscriptionHistoryEntry,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

const SUPERADMIN_ACTOR: SuperadminActorContext = {
  actorId: '00000000-0000-4000-8000-000000000011',
  sessionId: '00000000-0000-4000-8000-000000000012',
  roleId: 'SUPERADMIN',
  permissions: Object.values(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS),
  requestId: '00000000-0000-4000-8000-000000000013',
  ipAddress: null,
};

const SEED_RECORDS: readonly SuperadminSubscriptionViewRecord[] = [
  { id: 'sub-01', libraryId: 'lib-01', planId: 'plan-ent', libraryName: 'Takshila Central Library', planName: 'Enterprise', status: 'ACTIVE', displayStatus: 'Active', billingCycle: 'YEARLY', displayCycle: 'Yearly', mrr: 12000, recurringAmountMinor: '1200000', currency: 'INR', startsAt: '2026-01-01T00:00:00.000Z', expiresAt: null, renewalDate: null, gracePeriodDays: 7, autoRenewal: true, discountPercent: null, branchesCount: 4, revision: 0, updatedAt: '2026-12-01T00:00:00.000Z' },
  { id: 'sub-02', libraryId: 'lib-02', planId: 'plan-pro', libraryName: 'Nalanda Study Hall', planName: 'Pro', status: 'ACTIVE', displayStatus: 'Active', billingCycle: 'MONTHLY', displayCycle: 'Monthly', mrr: 4500, recurringAmountMinor: '450000', currency: 'INR', startsAt: '2026-02-01T00:00:00.000Z', expiresAt: null, renewalDate: null, gracePeriodDays: 7, autoRenewal: true, discountPercent: null, branchesCount: 2, revision: 0, updatedAt: '2026-12-02T00:00:00.000Z' },
  { id: 'sub-03', libraryId: 'lib-03', planId: 'plan-starter', libraryName: 'Saraswati Wing', planName: 'Starter', status: 'TRIAL', displayStatus: 'Trial', billingCycle: 'MONTHLY', displayCycle: 'Monthly', mrr: 0, recurringAmountMinor: null, currency: null, startsAt: '2026-12-01T00:00:00.000Z', expiresAt: null, renewalDate: null, gracePeriodDays: 7, autoRenewal: false, discountPercent: null, branchesCount: 1, revision: 0, updatedAt: '2026-12-03T00:00:00.000Z' },
  { id: 'sub-04', libraryId: 'lib-04', planId: 'plan-pro', libraryName: 'Vikramshila Scholars', planName: 'Pro', status: 'GRACE_PERIOD', displayStatus: 'Grace Period', billingCycle: 'MONTHLY', displayCycle: 'Monthly', mrr: 4500, recurringAmountMinor: '450000', currency: 'INR', startsAt: '2026-03-01T00:00:00.000Z', expiresAt: null, renewalDate: null, gracePeriodDays: 7, autoRenewal: true, discountPercent: null, branchesCount: 2, revision: 0, updatedAt: '2026-12-04T00:00:00.000Z' },
  { id: 'sub-05', libraryId: 'lib-05', planId: 'plan-pro', libraryName: 'Aryabhata Center', planName: 'Pro', status: 'PAST_DUE', displayStatus: 'Past Due', billingCycle: 'MONTHLY', displayCycle: 'Monthly', mrr: 4500, recurringAmountMinor: '450000', currency: 'INR', startsAt: '2026-04-01T00:00:00.000Z', expiresAt: null, renewalDate: null, gracePeriodDays: 7, autoRenewal: true, discountPercent: null, branchesCount: 1, revision: 0, updatedAt: '2026-12-05T00:00:00.000Z' },
  { id: 'sub-06', libraryId: 'lib-06', planId: 'plan-starter', libraryName: 'Gargi Library', planName: 'Starter', status: 'SUSPENDED', displayStatus: 'Suspended', billingCycle: 'MONTHLY', displayCycle: 'Monthly', mrr: 1500, recurringAmountMinor: '150000', currency: 'INR', startsAt: '2026-05-01T00:00:00.000Z', expiresAt: null, renewalDate: null, gracePeriodDays: 7, autoRenewal: false, discountPercent: null, branchesCount: 1, revision: 0, updatedAt: '2026-12-06T00:00:00.000Z' },
  { id: 'sub-07', libraryId: 'lib-07', planId: 'plan-starter', libraryName: 'Chanakya Hall', planName: 'Starter', status: 'CANCELLED', displayStatus: 'Cancelled', billingCycle: 'MONTHLY', displayCycle: 'Monthly', mrr: 0, recurringAmountMinor: '0', currency: 'INR', startsAt: '2026-06-01T00:00:00.000Z', expiresAt: null, renewalDate: null, gracePeriodDays: 0, autoRenewal: false, discountPercent: null, branchesCount: 1, revision: 1, updatedAt: '2026-12-07T00:00:00.000Z' },
  { id: 'sub-08', libraryId: 'lib-08', planId: 'plan-starter', libraryName: 'Kautilya Wing', planName: 'Starter', status: 'EXPIRED', displayStatus: 'Expired', billingCycle: 'YEARLY', displayCycle: 'Yearly', mrr: 0, recurringAmountMinor: '0', currency: 'INR', startsAt: '2025-01-01T00:00:00.000Z', expiresAt: null, renewalDate: null, gracePeriodDays: 0, autoRenewal: false, discountPercent: null, branchesCount: 1, revision: 1, updatedAt: '2026-12-08T00:00:00.000Z' },
];

function createOrchestratorDouble() {
  const store = new Map<string, SuperadminSubscriptionViewRecord>(SEED_RECORDS.map((r) => [r.id, r]));
  const historyStore = new Map<string, SuperadminSubscriptionHistoryEntry[]>();
  const idempotencyCache = new Map<string, unknown>();
  const auditLog: Array<{ operation: string; resourceId: string }> = [];
  const outboxEvents: Array<{ eventType: string; aggregateId: string }> = [];

  const repo: OverviewQueryStoragePort = {
    async save(record) {
      store.set(record.id, record);
    },
    async appendHistory(entry) {
      const prev = historyStore.get(entry.subscriptionId) ?? [];
      historyStore.set(entry.subscriptionId, [entry, ...prev]);
    },
    async allAsync() {
      return Array.from(store.values());
    },
    async list(filters) {
      const search = filters.search?.trim().toLowerCase() ?? '';
      const status = filters.status?.trim().toLowerCase() ?? '';
      const filtered = Array.from(store.values()).filter((item) => {
        if (search && !`${item.id} ${item.libraryName} ${item.planName}`.toLowerCase().includes(search)) return false;
        if (status && status !== 'all' && item.status.toLowerCase() !== status && item.displayStatus.toLowerCase() !== status) return false;
        return true;
      });
      const offset = (filters.page - 1) * filters.limit;
      return {
        items: filtered.slice(offset, offset + filters.limit),
        allSummaryItems: Array.from(store.values()),
        total: filtered.length,
        page: filters.page,
        limit: filters.limit,
      };
    },
    async findById(id) {
      return store.get(id) ?? null;
    },
    async listHistory(subscriptionId, limit) {
      return (historyStore.get(subscriptionId) ?? []).slice(0, limit);
    },
    async validatePromotionAsync(code, basePriceMajor = 0) {
      const discount = Math.round(basePriceMajor * 0.1 * 100) / 100;
      return {
        promotionId: 'promo-double-1',
        code: code.trim().toUpperCase(),
        description: 'Test 10% off',
        discountKind: 'PERCENT',
        discountAmountMinor: null,
        discountPercent: 10,
        computedDiscountRupees: discount,
        effectiveDiscountPercent: 10,
        finalAmountRupees: Math.round((basePriceMajor - discount) * 100) / 100,
        currency: 'INR',
        expiresAt: null,
      };
    },
  };

  const idempotency: CoreIdempotencyPort = {
    async execute<T>(key: string, scope: string, work: () => Promise<T>): Promise<T> {
      const k = `${scope}:${key}`;
      if (idempotencyCache.has(k)) return idempotencyCache.get(k) as T;
      const res = await work();
      idempotencyCache.set(k, res);
      return res;
    },
  };
  const audit: CoreAuditPort = {
    async record(entry) {
      auditLog.push({ operation: entry.operation, resourceId: entry.resourceId });
    },
  };
  const outbox: CoreOutboxPort = {
    async publish(eventType, aggregateId) {
      outboxEvents.push({ eventType, aggregateId });
    },
  };

  const auth = new SuperadminSubscriptionsOverviewAuthorizationService();
  const responseMapper = new SuperadminSubscriptionsOverviewResponseMapper();
  const ragMapper = new SuperadminSubscriptionsOverviewRagMapper();

  const orchestrator = new SuperadminSubscriptionsOverviewOrchestratorService(
    new SuperadminSubscriptionsOverviewSubscriptionListQueryService(auth, repo, responseMapper, ragMapper),
    new SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService(auth, repo, responseMapper),
    new SuperadminSubscriptionsOverviewSubscriptionCreateService(auth, repo, responseMapper, idempotency, audit, outbox),
    new SuperadminSubscriptionsOverviewSubscriptionUpdateService(auth, repo, responseMapper, idempotency, audit, outbox),
    new SuperadminSubscriptionsOverviewSubscriptionActionService(auth, repo, responseMapper, idempotency, audit, outbox),
    new SuperadminSubscriptionsOverviewSubscriptionHistoryService(auth, repo),
  );

  return { orchestrator, auditLog, outboxEvents };
}

test('subscriptions-overview lists states, filters, summarizes KPIs, and emits RAG output', async () => {
  const { orchestrator } = createOrchestratorDouble();

  const list = await orchestrator.list(SUPERADMIN_ACTOR, { page: 1, limit: 10 });
  assert.ok('items' in list);
  assert.equal(list.total, 8);
  assert.equal(list.summary.activeCount, 2);
  assert.equal(list.summary.trialCount, 1);
  assert.equal(list.summary.cancelledOrExpiredCount, 2);

  const filtered = await orchestrator.list(SUPERADMIN_ACTOR, { status: 'Grace Period' });
  assert.ok('items' in filtered);
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items[0]?.libraryName, 'Vikramshila Scholars');

  const rag = await orchestrator.list(SUPERADMIN_ACTOR, { format: 'rag' });
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /# Superadmin Subscriptions Overview/);
  assert.match(rag.document, /Takshila Central Library/);
});

test('subscriptions-overview creates with idempotency, updates with revision conflict check, and applies lifecycle actions', async () => {
  const { orchestrator, auditLog, outboxEvents } = createOrchestratorDouble();

  const created1 = await orchestrator.create(
    SUPERADMIN_ACTOR,
    {
      tenant: 'Patanjali Digital Library',
      email: 'billing@patanjali.edu',
      plan: 'Pro',
      cycle: 'Monthly',
      customPrice: 2499,
      branchesCount: 4,
      isTrial: false,
      couponCode: 'SAVE10',
    },
    'idem-create-1',
  );
  const created2 = await orchestrator.create(
    SUPERADMIN_ACTOR,
    {
      tenant: 'Patanjali Digital Library',
      email: 'billing@patanjali.edu',
      plan: 'Pro',
      cycle: 'Monthly',
      customPrice: 2499,
      branchesCount: 4,
      isTrial: false,
      couponCode: 'SAVE10',
    },
    'idem-create-1',
  );

  assert.equal(created1.subscription.id, created2.subscription.id);
  assert.equal(created1.subscription.discountPercent, 10);

  await assert.rejects(
    () =>
      orchestrator.update(SUPERADMIN_ACTOR, created1.subscription.id, {
        mrr: 2999,
        expectedRevision: 99,
      }),
    /REVISION_MISMATCH/,
  );

  const actioned = await orchestrator.applyAction(SUPERADMIN_ACTOR, {
    subscriptionId: created1.subscription.id,
    plan: 'Enterprise',
    cycle: 'Yearly',
    mrr: 4999,
    status: 'Suspended',
    gracePeriodDays: 5,
    autoRenewal: false,
    reason: 'Manual superadmin hold',
  });
  assert.equal(actioned.subscription.status, 'SUSPENDED');
  assert.equal(actioned.subscription.revision, 1);

  const history = await orchestrator.history(SUPERADMIN_ACTOR, {
    subscriptionId: created1.subscription.id,
    limit: 10,
  });
  assert.equal(history.items.length, 2);
  assert.ok(auditLog.length >= 2);
  assert.ok(outboxEvents.length >= 2);
});

test('subscriptions-overview blocks unauthorized actors and fails closed without PostgreSQL DataSource', async () => {
  const { orchestrator } = createOrchestratorDouble();
  await assert.rejects(
    () =>
      orchestrator.list(
        { ...SUPERADMIN_ACTOR, roleId: 'LIBRARY_OWNER' },
        { page: 1, limit: 10 },
      ),
    /ROLE_DENIED/,
  );

  const liveRepo = new SuperadminSubscriptionsOverviewSearchRepository();
  await assert.rejects(
    () => liveRepo.list({ page: 1, limit: 10 }),
    /DATASOURCE_UNAVAILABLE/,
  );
});

test('subscriptions-overview validates live PERCENT and FIXED promotions and rejects inactive/expired/exhausted codes', async () => {
  const promoRepo = new SuperadminSubscriptionsOverviewSearchRepository({
    isInitialized: true,
    async query(sql: string, params: unknown[] = []) {
      assert.match(sql, /FROM public\.superadmin_saas_promotions/);
      const code = String(params[0] ?? '').trim().toUpperCase();
      if (code === 'E2EPROMO') {
        return [{
          id: 'promo-1',
          code: 'E2EPROMO',
          description: '20% off',
          active: true,
          discount_kind: 'PERCENT',
          discount_amount_minor: null,
          currency: null,
          discount_percent: '20.0000',
          expires_at: null,
          max_uses: 50,
          is_expired: false,
          redemption_count: 1,
        }];
      }
      if (code === 'FLAT500') {
        return [{
          id: 'promo-2',
          code: 'FLAT500',
          description: 'Rs 500 off',
          active: true,
          discount_kind: 'FIXED',
          discount_amount_minor: '50000',
          currency: 'INR',
          discount_percent: null,
          expires_at: null,
          max_uses: null,
          is_expired: false,
          redemption_count: 0,
        }];
      }
      if (code === 'OLDCODE') {
        return [{
          id: 'promo-3',
          code: 'OLDCODE',
          description: null,
          active: true,
          discount_kind: 'PERCENT',
          discount_amount_minor: null,
          currency: null,
          discount_percent: '15.0000',
          expires_at: '2025-01-01T00:00:00.000Z',
          max_uses: 10,
          is_expired: true,
          redemption_count: 0,
        }];
      }
      return [];
    },
  } as never);

  const pctQuote = await promoRepo.validatePromotionAsync('e2epromo', 2500);
  assert.equal(pctQuote.code, 'E2EPROMO');
  assert.equal(pctQuote.computedDiscountRupees, 500);
  assert.equal(pctQuote.finalAmountRupees, 2000);
  assert.equal(pctQuote.effectiveDiscountPercent, 20);

  const flatQuote = await promoRepo.validatePromotionAsync('FLAT500', 2500);
  assert.equal(flatQuote.computedDiscountRupees, 500);
  assert.equal(flatQuote.finalAmountRupees, 2000);
  assert.equal(flatQuote.effectiveDiscountPercent, 20);

  await assert.rejects(() => promoRepo.validatePromotionAsync('OLDCODE', 2500), /expired/);
  await assert.rejects(() => promoRepo.validatePromotionAsync('NOPE', 2500), /NOT_FOUND/);
});

test('subscriptions-overview enforces fail-closed promo port, CAS conflict, safe helpers, DTO validators, Rule 50 events, and RAG pass-through', async () => {
  for (const evt of Object.values(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS)) {
    assert.match(evt, /^[A-Z][A-Z0-9_]{0,63}\.[A-Z][A-Z0-9_]{0,63}\.[A-Z][A-Z0-9_]{0,63}$/);
  }
  assert.equal(escapeLikePattern('50%_\\x'), '50\\%\\_\\\\x');
  const clause = buildOverviewFilterClause({ search: '100%_a', status: 'Active', cycle: 'Yearly', plan: 'Pro' });
  assert.match(clause.whereSql, /ESCAPE '\\'/);
  assert.equal(clause.params[0], '%100\\%\\_a%');

  assert.throws(() => mapOverviewPgError({ code: '22P02' }, 'FB'), SuperadminSubscriptionsOverviewValidationException);
  assert.throws(() => mapOverviewPgError({ code: '23505' }, 'FB'), SuperadminSubscriptionsOverviewConflictException);
  assert.throws(
    () => mapOverviewPgError({ message: 'RAW SQL LEAK' }, 'FB'),
    (e: unknown) => e instanceof SuperadminSubscriptionsOverviewInternalException && e.message === 'FB',
  );

  // Create without promo lookup port must fail closed instead of inventing 10% discount
  const noPromoCreate = new SuperadminSubscriptionsOverviewSubscriptionCreateService(
    new SuperadminSubscriptionsOverviewAuthorizationService(),
    {
      async save() {},
      async appendHistory() {},
      async allAsync() { return []; },
      async list() { return { items: [], total: 0, page: 1, limit: 10 }; },
      async findById() { return null; },
      async listHistory() { return []; },
    },
    new SuperadminSubscriptionsOverviewResponseMapper(),
  );
  await assert.rejects(
    () => noPromoCreate.execute(SUPERADMIN_ACTOR, {
      tenant: 'Test Lib', email: 'a@b.com', plan: 'Pro', cycle: 'Monthly',
      customPrice: 1000, branchesCount: 1, isTrial: false, couponCode: 'SAVE10',
    }),
    /PROMOTION_LOOKUP_UNAVAILABLE/,
  );

  // Conflict when DB create hits existing row in canonical superadmin_saas_subscriptions
  const canonicalRecord: SuperadminSubscriptionViewRecord = {
    ...SEED_RECORDS[0],
    id: '00000000-0000-4000-8000-000000000101',
    libraryId: '00000000-0000-4000-8000-000000000102',
    planId: '00000000-0000-4000-8000-000000000103',
  };
  const conflictRepo = new SuperadminSubscriptionsOverviewSearchRepository({
    isInitialized: true,
    async query(sql: string) {
      if (sql.includes('FROM public.superadmin_saas_plans')) return [{ id: canonicalRecord.planId }];
      if (sql.includes('FROM public.libraries')) return [{ id: canonicalRecord.libraryId }];
      assert.match(sql, /INSERT INTO public\.superadmin_saas_subscriptions/);
      assert.match(sql, /ON CONFLICT \(id\) DO NOTHING RETURNING id::text AS id/);
      return [];
    },
  } as never);
  await assert.rejects(() => conflictRepo.save(canonicalRecord), SuperadminSubscriptionsOverviewConflictException);

  // Verify non-UUID lookup returns null safely, YEARLY stores 12x minor units, and plan rename resolves UUID
  const seenParams: Array<{ sql: string; params?: unknown[] }> = [];
  const canonicalWriteRepo = new SuperadminSubscriptionsOverviewSearchRepository({
    isInitialized: true,
    async query(sql: string, params?: unknown[]) {
      seenParams.push({ sql, params });
      if (sql.includes('FROM public.superadmin_saas_plans')) return [{ id: '00000000-0000-4000-8000-000000000999' }];
      if (sql.includes('FROM public.libraries')) return [{ id: canonicalRecord.libraryId }];
      return [[{ id: canonicalRecord.id }], 1];
    },
  } as never);
  assert.equal(await canonicalWriteRepo.findById('not-a-uuid'), null);
  await canonicalWriteRepo.save(canonicalRecord);
  const insertCall = seenParams.find((c) => c.sql.includes('INSERT INTO public.superadmin_saas_subscriptions'));
  assert.equal(insertCall?.params?.[8], String(12000 * 100 * 12));
  assert.equal(insertCall?.params?.[9], 'INR');

  // Verify TRIAL clears money/currency to satisfy CHK_superadmin_saas_subscriptions_money
  await canonicalWriteRepo.save({ ...canonicalRecord, status: 'TRIAL', mrr: 0, recurringAmountMinor: '0', currency: 'INR' });
  const trialInsert = seenParams.filter((c) => c.sql.includes('INSERT INTO public.superadmin_saas_subscriptions'))[1];
  assert.equal(trialInsert?.params?.[8], null);
  assert.equal(trialInsert?.params?.[9], null);

  // Verify missing libraryId fails closed instead of generating random UUID
  await assert.rejects(
    () => canonicalWriteRepo.save({ ...canonicalRecord, libraryId: '' }),
    (e: unknown) => e instanceof SuperadminSubscriptionsOverviewValidationException && e.message.includes('LIBRARY_ID_REQUIRED'),
  );

  // DTO class-validator bounds
  const fDto = new SuperadminSubscriptionsOverviewFilterDto();
  fDto.page = 10001;
  assert.ok(validateSync(fDto).length > 0);
  const cDto = new SuperadminSubscriptionsOverviewSubscriptionCreateRequestDto();
  cDto.tenant = 'Nalanda Central';
  cDto.email = 'billing@nalanda.edu';
  cDto.plan = 'Pro';
  cDto.cycle = 'Monthly';
  cDto.customPrice = 1500;
  cDto.branchesCount = 2;
  cDto.isTrial = false;
  assert.equal(validateSync(cDto).length, 0);

  assert.equal(Object.keys(OVERVIEW_MOCK_SCENARIOS).length, 8);

  // QueryController RAG direct pass-through + NaN amount rejection
  const { orchestrator } = createOrchestratorDouble();
  const repoDouble: OverviewQueryStoragePort = {
    async save() {}, async appendHistory() {},
    async allAsync() { return SEED_RECORDS; },
    async list(f) { return { items: SEED_RECORDS.slice(0, f.limit), allSummaryItems: SEED_RECORDS, total: SEED_RECORDS.length, page: f.page, limit: f.limit }; },
    async findById(id) { return SEED_RECORDS.find((r) => r.id === id) ?? null; },
    async listHistory() { return []; },
  };
  const auth = new SuperadminSubscriptionsOverviewAuthorizationService();
  const resMap = new SuperadminSubscriptionsOverviewResponseMapper();
  const qCtrl = new SuperadminSubscriptionsOverviewQueryController(
    new SuperadminSubscriptionsOverviewSubscriptionListQueryService(auth, repoDouble, resMap, new SuperadminSubscriptionsOverviewRagMapper()),
    new SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService(auth, repoDouble, resMap),
    new SuperadminSubscriptionsOverviewSubscriptionHistoryService(auth, repoDouble),
  );
  const req = {
    user: { actorId: SUPERADMIN_ACTOR.actorId, sessionId: SUPERADMIN_ACTOR.sessionId, roleId: 'SUPERADMIN', permissions: [...SUPERADMIN_ACTOR.permissions] },
    headers: { 'x-request-id': SUPERADMIN_ACTOR.requestId },
    ip: '127.0.0.1',
  };
  const ragRes = await qCtrl.list(req, {}, 'rag');
  assert.ok(ragRes && 'format' in ragRes && ragRes.format === 'rag');
  assert.ok('document' in ragRes && !('data' in ragRes));
  assert.throws(() => qCtrl.validatePromotion(req, 'SAVE10', 'not-a-number'), /INVALID_AMOUNT/);
  assert.ok(orchestrator);
});
