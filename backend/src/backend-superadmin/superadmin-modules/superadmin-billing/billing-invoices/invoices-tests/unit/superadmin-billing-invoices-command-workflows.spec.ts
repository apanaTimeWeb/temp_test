// RESPONSIBILITY: Executable unit tests verifying billing-invoices PostgreSQL command workflows, audit/outbox persistence, and failure-policy SQL correctness.
// FLOW: Test runner -> billing-invoices services & search repository -> PostgreSQL DataSource mock

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SUPERADMIN_BILLING_INVOICES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';
import { SuperadminBillingInvoicesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.repository.js';
import { SuperadminBillingInvoicesAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-authorization.service.js';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.js';
import type { SuperadminBillingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

const SUPERADMIN_ACTOR: SuperadminBillingActorContext = {
  actorId: '11111111-1111-4111-8111-111111111111',
  roleId: 'SUPERADMIN',
  sessionId: 'sess-cmd-test-1',
  requestId: 'req-cmd-test-1',
  permissions: [SUPERADMIN_BILLING_INVOICES_PERMISSIONS.FAILURE_POLICY_UPDATE],
};

test('getFailurePolicyAsync queries superadmin_billing_failure_policies without invalid deleted_at column', async () => {
  const queries: string[] = [];
  const ds = {
    isInitialized: true,
    query: async (sql: string) => {
      queries.push(sql);
      return [
        {
          max_retries: 4,
          retry_interval_hours: 12,
          grace_days_before_suspension: 9,
          auto_suspend_on_final_failure: true,
          notify_whatsapp_on_failure: true,
          notify_email_on_failure: true,
          updated_at: '2026-10-01T00:00:00.000Z',
        },
      ];
    },
  } as unknown as DataSource;

  const repo = new SuperadminBillingInvoicesSearchRepository(ds);
  const policy = await repo.getFailurePolicyAsync();

  assert.equal(queries.length, 1);
  assert.doesNotMatch(queries[0], /deleted_at/i);
  assert.match(queries[0], /public\.superadmin_billing_failure_policies/i);
  assert.equal(policy.maxRetries, 4);
  assert.equal(policy.graceDaysBeforeSuspension, 9);
});

test('payment failure policy update persists policy, audit_logs, and outbox_events in PostgreSQL when DataSource is initialized', async () => {
  const executed: Array<{ sql: string; params?: unknown[] }> = [];
  const manager = {
    query: async (sql: string, params?: unknown[]) => {
      executed.push({ sql, params });
      if (sql.includes('FROM public.users')) {
        return [{ id: SUPERADMIN_ACTOR.actorId }];
      }
      return [];
    },
  };

  const ds = {
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      executed.push({ sql, params });
      return [
        {
          max_retries: params?.[0],
          retry_interval_hours: params?.[1],
          grace_days_before_suspension: params?.[2],
          auto_suspend_on_final_failure: params?.[3],
          notify_whatsapp_on_failure: params?.[4],
          notify_email_on_failure: params?.[5],
          updated_at: '2026-10-01T00:00:00.000Z',
        },
      ];
    },
    transaction: async <T>(fn: (m: typeof manager) => Promise<T>) => fn(manager),
  } as unknown as DataSource;

  const repo = new SuperadminBillingInvoicesSearchRepository(ds);
  const auth = new SuperadminBillingInvoicesAuthorizationService();
  const service = new SuperadminBillingInvoicesPaymentFailurePolicyUpdateService(auth, repo);

  const result = await service.execute(SUPERADMIN_ACTOR, {
    maxRetries: 5,
    retryIntervalHours: 8,
    graceDaysBeforeSuspension: 14,
    autoSuspendOnFinalFailure: false,
    notifyWhatsappOnFailure: true,
    notifyEmailOnFailure: false,
  });

  assert.equal(result.maxRetries, 5);
  assert.ok(executed.some((entry) => entry.sql.includes('INSERT INTO public.superadmin_billing_failure_policies')));
  const auditInsert = executed.find((entry) => entry.sql.includes('INSERT INTO public.audit_logs'));
  assert.ok(auditInsert);
  assert.match(auditInsert.sql, /operation,\s*occurred_at,\s*outcome,\s*resource_type,\s*resource_id,\s*request_id/);
  assert.doesNotMatch(auditInsert.sql, /\baction\b|\btarget_type\b|\btarget_id\b/);

  const outboxInsert = executed.find((entry) => entry.sql.includes('INSERT INTO public.outbox_events'));
  assert.ok(outboxInsert);
  assert.match(outboxInsert.sql, /event_id,\s*event_type,\s*aggregate_id,\s*payload,\s*schema_version,\s*available_at,\s*attempt_count,\s*status/);
  assert.match(String(outboxInsert.params?.[2] ?? ''), /^[0-9a-f-]{36}$/i);
});

test('listAsync pushes search, filters, and LIMIT/OFFSET pagination directly to PostgreSQL', async () => {
  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  const ds = {
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      captured.push({ sql, params });
      if (sql.includes('AS total')) return [{ total: 1 }];
      return [];
    },
  } as unknown as DataSource;

  const repo = new SuperadminBillingInvoicesSearchRepository(ds);
  const res = await repo.listAsync({
    search: 'Takshila',
    status: 'Paid',
    billingCycle: 'Annual',
    gateway: 'Razorpay',
    page: 2,
    limit: 15,
  });

  assert.equal(res.total, 1);
  assert.equal(res.page, 2);
  assert.equal(res.limit, 15);
  const itemsQuery = captured.find((q) => q.sql.includes('LIMIT $6::int OFFSET $7::int'));
  assert.ok(itemsQuery);
  assert.deepEqual(itemsQuery.params, ['%Takshila%', 'Paid', 'Annual', 'Razorpay', null, 15, 15]);
});
