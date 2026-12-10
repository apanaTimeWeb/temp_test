// RESPONSIBILITY: Superadmin module artifact for core-contracts.stub.ts.
import type { SuperadminActiveSubscriberRecord } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

export interface ActiveSubscribersWhatsAppDispatchPort {
  sendBulk(payload: {
    subscriberIds: readonly string[];
    templateKey: string;
    message: string;
    requestId: string;
  }): Promise<{
    dispatchedCount: number;
    skippedCount: number;
    batchId: string;
  }>;
}

export interface ActiveSubscribersReadStoragePort {
  list(filters: {
    search?: string;
    status?: string;
    plan?: string;
    cycle?: string;
    page: number;
    limit: number;
  }): Promise<{
    items: readonly SuperadminActiveSubscriberRecord[];
    total: number;
    page: number;
    limit: number;
  }>;
}

export function createActiveSubscribersCoreStubs(): {
  whatsapp: ActiveSubscribersWhatsAppDispatchPort;
  dispatchedBatches: Array<{ batchId: string; subscriberIds: readonly string[]; templateKey: string }>;
} {
  const dispatchedBatches: Array<{
    batchId: string;
    subscriberIds: readonly string[];
    templateKey: string;
  }> = [];

  return {
    dispatchedBatches,
    whatsapp: {
      async sendBulk(payload) {
        const batchId = `wa-batch-${dispatchedBatches.length + 1}`;
        dispatchedBatches.push({
          batchId,
          subscriberIds: [...payload.subscriberIds],
          templateKey: payload.templateKey,
        });
        return {
          dispatchedCount: payload.subscriberIds.length,
          skippedCount: 0,
          batchId,
        };
      },
    },
  };
}
