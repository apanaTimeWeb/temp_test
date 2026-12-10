// RESPONSIBILITY: Superadmin module artifact for core-contracts.stub.ts.
import type { FeaturesOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

export interface FeaturesOverviewAuditPort {
  record(entry: {
    actor: FeaturesOverviewActorContext;
    operation: string;
    resourceId: string;
    payload: Record<string, unknown>;
  }): Promise<void>;
}

export interface FeaturesOverviewOutboxPort {
  publish(eventType: string, aggregateId: string, payload: Record<string, unknown>): Promise<void>;
}

export function createFeaturesOverviewCoreStubs(): {
  audit: FeaturesOverviewAuditPort;
  outbox: FeaturesOverviewOutboxPort;
  auditLog: Array<{ operation: string; resourceId: string }>;
  outboxEvents: Array<{ eventType: string; aggregateId: string }>;
} {
  const auditLog: Array<{ operation: string; resourceId: string }> = [];
  const outboxEvents: Array<{ eventType: string; aggregateId: string }> = [];
  return {
    auditLog,
    outboxEvents,
    audit: {
      async record(entry) {
        auditLog.push({ operation: entry.operation, resourceId: entry.resourceId });
      },
    },
    outbox: {
      async publish(eventType, aggregateId) {
        outboxEvents.push({ eventType, aggregateId });
      },
    },
  };
}
