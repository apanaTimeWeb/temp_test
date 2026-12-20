// RESPONSIBILITY: Behavioral unit tests for subscriptions-active-subscribers using explicit repository/port doubles, validators, RAG PII masking, and controller metadata checks.

import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateSync } from 'class-validator';

import {
  SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_EVENTS,
  SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';
import { SuperadminSubscriptionsActiveSubscribersQueryCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-controllers/superadmin-subscriptions-active-subscribers-command.controller.js';
import { SuperadminSubscriptionsActiveSubscribersQueryQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-controllers/superadmin-subscriptions-active-subscribers-query.controller.js';
import { SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-dto/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch-request.dto.js';
import { SuperadminSubscriptionsActiveSubscribersFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-dto/superadmin-subscriptions-active-subscribers-filter.dto.js';
import {
  SuperadminActiveSubscribersConflictException,
  SuperadminActiveSubscribersInternalException,
  SuperadminActiveSubscribersValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-exceptions/superadmin-subscriptions-active-subscribers-exceptions.js';
import { SuperadminSubscriptionsActiveSubscribersRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-mappers/superadmin-subscriptions-active-subscribers-rag.mapper.js';
import { SuperadminSubscriptionsActiveSubscribersResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-mappers/superadmin-subscriptions-active-subscribers-response.mapper.js';
import {
  buildSubscriberFilterClause,
  escapeLikePattern,
  mapActiveSubscribersPgError,
  normalizeAuditMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.helpers.js';
import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.js';
import { SuperadminSubscriptionsActiveSubscribersSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-search.repository.js';
import { SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-active-subscribers-query.service.js';
import { SuperadminSubscriptionsActiveSubscribersAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-authorization.service.js';
import { SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.js';
import { STUB_SUPERADMIN_ACTOR } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-tests/fixtures/core-contracts.stub.js';
import { ACTIVE_SUBSCRIBERS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-tests/fixtures/superadmin-subscriptions-active-subscribers-mock-scenarios.js';
import type {
  ActiveSubscribersReadStoragePort,
  ActiveSubscribersWhatsAppDispatchPort,
  SuperadminActiveSubscriberRecord,
  SuperadminActiveSubscribersActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

const SUPERADMIN_ACTOR: SuperadminActiveSubscribersActorContext = {
  ...STUB_SUPERADMIN_ACTOR,
  permissions: Object.values(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS),
};

const TEST_SUBSCRIBERS: readonly SuperadminActiveSubscriberRecord[] = [
  { id: 'sub-act-01', tenant: 'Nalanda Central', plan: 'Enterprise', cycle: 'Yearly', mrr: 12000, status: 'Paid', phone: '+919876543210', email: 'nalanda@example.com', billingContact: 'accounts@nalanda.example' },
  { id: 'sub-act-02', tenant: 'Takshila Study', plan: 'Pro', cycle: 'Monthly', mrr: 4500, status: 'Due Soon', phone: '+919876543211' },
  { id: 'sub-act-03', tenant: 'Saraswati Reading Room', plan: 'Pro', cycle: 'Monthly', mrr: 4500, status: 'Overdue', phone: '+919876543212', billingContact: '+919876543212' },
  { id: 'sub-act-04', tenant: 'Vikramshila Hub', plan: 'Starter', cycle: 'Monthly', mrr: 1500, status: 'Overdue' },
  { id: 'sub-act-05', tenant: 'Aryabhata Academy', plan: 'Enterprise', cycle: 'Yearly', mrr: 12000, status: 'Paid', phone: '+919876543214' },
  { id: 'sub-act-06', tenant: 'Chanakya Hall', plan: 'Pro', cycle: 'Yearly', mrr: 4000, status: 'Paid', phone: '+919876543215' },
  { id: 'sub-act-07', tenant: 'Gargi Library', plan: 'Pro', cycle: 'Monthly', mrr: 4500, status: 'Overdue', phone: '+919876543216' },
  { id: 'sub-act-08', tenant: 'Kautilya Wing', plan: 'Starter', cycle: 'Monthly', mrr: 1500, status: 'Due Soon', phone: '+919876543217' },
];

function createPortDouble(): {
  readPort: ActiveSubscribersReadStoragePort;
  whatsappPort: ActiveSubscribersWhatsAppDispatchPort;
  dispatchedBatches: Array<{ batchId: string; subscriberIds: readonly string[]; templateKey: string }>;
} {
  const dispatchedBatches: Array<{ batchId: string; subscriberIds: readonly string[]; templateKey: string }> = [];
  const readPort: ActiveSubscribersReadStoragePort = {
    async list(filters) {
      const search = filters.search?.trim().toLowerCase() ?? '';
      const filtered = TEST_SUBSCRIBERS.filter((item) => {
        if (search && !`${item.id} ${item.tenant} ${item.plan}`.toLowerCase().includes(search)) return false;
        if (filters.status && filters.status !== 'ALL' && item.status !== filters.status) return false;
        if (filters.plan && filters.plan !== 'all' && item.plan.toLowerCase() !== filters.plan.toLowerCase()) return false;
        if (filters.cycle && filters.cycle !== 'ALL' && item.cycle !== filters.cycle) return false;
        return true;
      });
      const offset = (filters.page - 1) * filters.limit;
      return {
        items: filtered.slice(offset, offset + filters.limit),
        allSummaryItems: TEST_SUBSCRIBERS,
        total: filtered.length,
        page: filters.page,
        limit: filters.limit,
      };
    },
    async findByIdsAsync(ids) {
      const set = new Set(ids);
      return TEST_SUBSCRIBERS.filter((r) => set.has(r.id));
    },
  };

  const whatsappPort: ActiveSubscribersWhatsAppDispatchPort = {
    async sendBulk(payload) {
      const batchId = `wa-batch-${dispatchedBatches.length + 1}`;
      dispatchedBatches.push({
        batchId,
        subscriberIds: [...payload.subscriberIds],
        templateKey: payload.templateKey,
      });
      return { dispatchedCount: payload.subscriberIds.length, skippedCount: 0, batchId };
    },
  };

  return { readPort, whatsappPort, dispatchedBatches };
}

test('active-subscribers lists subscribers, filters overdue, computes full KPIs, and emits PII-safe RAG format', async () => {
  const { readPort } = createPortDouble();
  const queryService = new SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService(
    new SuperadminSubscriptionsActiveSubscribersAuthorizationService(),
    readPort,
    new SuperadminSubscriptionsActiveSubscribersResponseMapper(),
    new SuperadminSubscriptionsActiveSubscribersRagMapper(),
  );

  const all = await queryService.execute(SUPERADMIN_ACTOR, { page: 1, limit: 10 });
  assert.ok('items' in all);
  assert.equal(all.total, 8);
  assert.equal(all.summary.paidCount, 3);
  assert.equal(all.summary.dueSoonCount, 2);
  assert.equal(all.summary.overdueCount, 3);
  assert.equal(all.summary.whatsappReachableCount, 7);

  const rag = await queryService.execute(SUPERADMIN_ACTOR, { status: 'Overdue', format: 'rag' });
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /# Superadmin Active Subscribers Directory/);
  assert.match(rag.document, /Saraswati Reading Room/);
  assert.doesNotMatch(rag.document, /\+919876543212/);
  assert.match(rag.document, /\*\*\*3212/);

  const ragAll = await queryService.execute(SUPERADMIN_ACTOR, { format: 'rag' });
  assert.ok('format' in ragAll && ragAll.format === 'rag');
  assert.doesNotMatch(ragAll.document, /accounts@nalanda\.example/);
  assert.match(ragAll.document, /a\*\*\*@nalanda\.example/);
});

test('active-subscribers bulk whatsapp deduplicates IDs, filters missing phone & overdue-only, and enforces authz', async () => {
  const { readPort, whatsappPort, dispatchedBatches } = createPortDouble();
  const bulkWhatsappService =
    new SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService(
      new SuperadminSubscriptionsActiveSubscribersAuthorizationService(),
      readPort,
      whatsappPort,
    );

  const dispatched = await bulkWhatsappService.execute(SUPERADMIN_ACTOR, {
    subscriberIds: ['sub-act-01', 'sub-act-03', 'sub-act-03', 'sub-act-04', 'sub-act-07'],
    templateKey: 'OVERDUE_REMINDER_V1',
    message: 'Your library subscription payment is overdue.',
    includeOverdueOnly: true,
  });

  assert.equal(dispatched.dispatchedCount, 2);
  assert.equal(dispatched.skippedCount, 2);
  assert.deepEqual(dispatched.eligibleIds, ['sub-act-03', 'sub-act-07']);
  assert.equal(dispatchedBatches.length, 1);

  await assert.rejects(
    () =>
      bulkWhatsappService.execute(
        { ...SUPERADMIN_ACTOR, permissions: [] },
        {
          subscriberIds: ['sub-act-03'],
          templateKey: 'OVERDUE_REMINDER_V1',
          message: 'Reminder',
        },
      ),
    /PERMISSION_DENIED/,
  );

  await assert.rejects(
    () => bulkWhatsappService.execute(SUPERADMIN_ACTOR, { subscriberIds: [], templateKey: 'X', message: 'Hi' }),
    (err: unknown) =>
      err instanceof SuperadminActiveSubscribersValidationException &&
      err.message.includes('INVALID_DISPATCH:subscriberIds') &&
      !err.message.includes('too_small'),
  );
});

test('active-subscribers repositories fail closed without PostgreSQL DataSource and service checks WhatsApp port', async () => {
  const liveRepo = new SuperadminSubscriptionsActiveSubscribersReadRepository();
  const searchRepo = new SuperadminSubscriptionsActiveSubscribersSearchRepository(liveRepo);

  await assert.rejects(() => liveRepo.list({ page: 1, limit: 10 }), /DATASOURCE_UNAVAILABLE/);
  await assert.rejects(() => searchRepo.searchOverdueWithPhoneAsync(), /DATASOURCE_UNAVAILABLE/);

  const { readPort } = createPortDouble();
  const serviceWithoutPort = new SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService(
    new SuperadminSubscriptionsActiveSubscribersAuthorizationService(),
    readPort,
  );
  await assert.rejects(
    () =>
      serviceWithoutPort.execute(SUPERADMIN_ACTOR, {
        subscriberIds: ['sub-act-03'],
        templateKey: 'OVERDUE_REMINDER_V1',
        message: 'Reminder',
      }),
    /WHATSAPP_PORT_UNAVAILABLE/,
  );
});

test('active-subscribers enforces Rule 50 event format, safe helpers, DTO validators, 8-state catalog, and controller RAG pass-through', async () => {
  assert.match(
    SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_EVENTS.WHATSAPP_DISPATCHED,
    /^[A-Z][A-Z0-9_]{0,63}\.[A-Z][A-Z0-9_]{0,63}\.[A-Z][A-Z0-9_]{0,63}$/,
  );
  assert.equal(escapeLikePattern('50%_\\x'), '50\\%\\_\\\\x');

  const filterClause = buildSubscriberFilterClause({
    search: '100%_test',
    status: 'Paid',
    plan: 'Pro',
    cycle: 'Yearly',
  });
  assert.match(filterClause.whereSql, /ESCAPE '\\'/);
  assert.equal(filterClause.params[0], '%100\\%\\_test%');

  const meta = normalizeAuditMeta({
    actorId: SUPERADMIN_ACTOR.actorId,
    requestId: 'not-a-uuid',
    ipAddress: 'fe80::1%eth0',
  });
  assert.equal(meta.requestId, null);
  assert.equal(meta.ipAddress, null);

  assert.throws(
    () => mapActiveSubscribersPgError({ code: '22P02' }, 'FALLBACK'),
    SuperadminActiveSubscribersValidationException,
  );
  assert.throws(
    () => mapActiveSubscribersPgError({ code: '23505' }, 'FALLBACK'),
    SuperadminActiveSubscribersConflictException,
  );
  assert.throws(
    () => mapActiveSubscribersPgError({ message: 'SECRET SQL DETAIL' }, 'FALLBACK'),
    (err: unknown) => err instanceof SuperadminActiveSubscribersInternalException && err.message === 'FALLBACK',
  );

  const filterDto = new SuperadminSubscriptionsActiveSubscribersFilterDto();
  filterDto.page = 10001;
  assert.ok(validateSync(filterDto).length > 0);

  const dispatchDto = new SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchRequestDto();
  dispatchDto.subscriberIds = ['sub-act-01'];
  dispatchDto.templateKey = 'OVERDUE_REMINDER_V1';
  dispatchDto.message = 'Reminder';
  assert.equal(validateSync(dispatchDto).length, 0);

  assert.equal(Object.keys(ACTIVE_SUBSCRIBERS_MOCK_SCENARIOS).length, 8);

  const { readPort, whatsappPort } = createPortDouble();
  const queryCtrl = new SuperadminSubscriptionsActiveSubscribersQueryQueryController(
    new SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService(
      new SuperadminSubscriptionsActiveSubscribersAuthorizationService(),
      readPort,
      new SuperadminSubscriptionsActiveSubscribersResponseMapper(),
      new SuperadminSubscriptionsActiveSubscribersRagMapper(),
    ),
  );
  const cmdCtrl = new SuperadminSubscriptionsActiveSubscribersQueryCommandController(
    new SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService(
      new SuperadminSubscriptionsActiveSubscribersAuthorizationService(),
      readPort,
      whatsappPort,
    ),
  );

  const req = {
    user: {
      actorId: SUPERADMIN_ACTOR.actorId,
      sessionId: SUPERADMIN_ACTOR.sessionId,
      roleId: 'SUPERADMIN',
      permissions: [...SUPERADMIN_ACTOR.permissions],
    },
    headers: { 'x-request-id': SUPERADMIN_ACTOR.requestId },
    ip: '127.0.0.1',
  };
  const ragDirect = await queryCtrl.list(req, { status: 'Overdue' }, 'rag');
  assert.ok(ragDirect && 'format' in ragDirect && ragDirect.format === 'rag');
  assert.ok('document' in ragDirect && !('data' in ragDirect));

  const cmdRes = await cmdCtrl.dispatchWhatsapp(req, {
    subscriberIds: ['sub-act-03'],
    templateKey: 'OVERDUE_REMINDER_V1',
    message: 'Reminder',
  });
  assert.equal(cmdRes.dispatchedCount, 1);
});
