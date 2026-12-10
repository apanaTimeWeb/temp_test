// RESPONSIBILITY: Ambient host-contract stubs for offline compilation/tests of billing-invoices (Rule 0A.2 item 7).
// FLOW: billing-invoices tests/harness -> core-contracts.stub.ts -> in-memory idempotency/audit/outbox ports

import type { SuperadminBillingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

export interface BillingInvoicesIdempotencyPort {
  execute<T>(key: string, scope: string, work: () => Promise<T>): Promise<T>;
}

export interface BillingInvoicesAuditPort {
  record(entry: {
    actor: SuperadminBillingActorContext;
    operation: string;
    resourceId: string;
    payload: Record<string, unknown>;
  }): Promise<void>;
}

export interface BillingInvoicesOutboxPort {
  publish(eventType: string, aggregateId: string, payload: Record<string, unknown>): Promise<void>;
}

export function createBillingInvoicesCoreStubs(): {
  idempotency: BillingInvoicesIdempotencyPort;
  audit: BillingInvoicesAuditPort;
  outbox: BillingInvoicesOutboxPort;
  auditLog: Array<{ operation: string; resourceId: string }>;
  outboxEvents: Array<{ eventType: string; aggregateId: string }>;
} {
  const seen = new Map<string, unknown>();
  const auditLog: Array<{ operation: string; resourceId: string }> = [];
  const outboxEvents: Array<{ eventType: string; aggregateId: string }> = [];
  return {
    auditLog,
    outboxEvents,
    idempotency: {
      async execute<T>(key: string, scope: string, work: () => Promise<T>): Promise<T> {
        const cacheKey = `${scope}:${key}`;
        if (seen.has(cacheKey)) {
          return seen.get(cacheKey) as T;
        }
        const result = await work();
        seen.set(cacheKey, result);
        return result;
      },
    },
    audit: {
      async record(entry): Promise<void> {
        auditLog.push({ operation: entry.operation, resourceId: entry.resourceId });
      },
    },
    outbox: {
      async publish(eventType, aggregateId): Promise<void> {
        outboxEvents.push({ eventType, aggregateId });
      },
    },
  };
}
