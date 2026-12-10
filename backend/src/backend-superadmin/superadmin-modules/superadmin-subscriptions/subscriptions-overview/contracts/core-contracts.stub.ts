// RESPONSIBILITY: Ambient host-contract stubs for offline compilation/tests of subscriptions-overview (Rule 0A.2 item 7).
// FLOW: subscriptions-overview tests/harness -> core-contracts.stub.ts -> in-memory idempotency/audit/outbox ports

import type {
  SuperadminActorContext,
  SuperadminSubscriptionHistoryEntry,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

export interface CoreIdempotencyPort {
  execute<T>(key: string, scope: string, work: () => Promise<T>): Promise<T>;
}

export interface CoreAuditPort {
  record(entry: {
    actor: SuperadminActorContext;
    operation: string;
    resourceId: string;
    payload: Record<string, unknown>;
  }): Promise<void>;
}

export interface CoreOutboxPort {
  publish(eventType: string, aggregateId: string, payload: Record<string, unknown>): Promise<void>;
}

export interface OverviewQueryStoragePort {
  list(filters: {
    search?: string;
    status?: string;
    cycle?: string;
    plan?: string;
    page: number;
    limit: number;
  }): Promise<{
    items: readonly SuperadminSubscriptionViewRecord[];
    total: number;
    page: number;
    limit: number;
  }>;
  findById(id: string): Promise<SuperadminSubscriptionViewRecord | null>;
  listHistory(subscriptionId: string, limit: number): Promise<readonly SuperadminSubscriptionHistoryEntry[]>;
}

export function createInMemoryCoreStubs(): {
  idempotency: CoreIdempotencyPort;
  audit: CoreAuditPort;
  outbox: CoreOutboxPort;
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
        const value = await work();
        seen.set(cacheKey, value);
        return value;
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
