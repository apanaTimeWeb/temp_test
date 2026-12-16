// hooks/useSuperadminIntegrationsOverviewMutations.ts
// Mutation hooks attaching idempotency keys, query invalidations, and deduplicated toasts.
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey, type ApiResponse } from '@/lib/api';
import {
  createApiKey,
  createWebhookEndpoint,
  deleteWebhookEndpoint,
  revokeApiKey,
  rotateApiKey,
  testIntegrationGatewayPing,
  testWebhookPing,
  toggleIntegrationGateway,
  triggerWebhookRetry,
  updateIntegrationGateway,
  updatePlanEntitlement,
  updateRateLimits,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.query_keys';
import type {
  ApiKeyCreatePayload,
  GatewayUpdatePayload,
  RateLimitPolicy,
  WebhookCreatePayload,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

async function assertMutationSuccess<T>(promise: Promise<ApiResponse<T>>): Promise<ApiResponse<T>> {
  const res = await promise;
  if (!res.success) {
    throw new Error(res.message || 'Operation failed');
  }
  return res;
}

export function useSuperadminIntegrationsOverviewMutations() {
  const queryClient = useQueryClient();

  const createToastMutation = <TArgs, TData>(
    fn: (args: TArgs) => Promise<ApiResponse<TData>>,
    invalidateKeys: readonly (readonly unknown[])[],
    toastId: string,
  ) =>
    useMutation({
      mutationFn: (args: TArgs) => assertMutationSuccess(fn(args)),
      onSuccess: (res) => {
        invalidateKeys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
        toast.success(res.message, { id: `${toastId}-success` });
      },
      onError: (err: Error) => toast.error(err.message, { id: `${toastId}-error` }),
    });

  return {
    toggleGateway: createToastMutation(
      ({ id, enabled }: { id: string; enabled: boolean }) => toggleIntegrationGateway(id, enabled, createIdempotencyKey()),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.gateways(), SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.summary()],
      'toggle-gw',
    ),
    updateGateway: createToastMutation(
      ({ id, payload }: { id: string; payload: GatewayUpdatePayload }) => updateIntegrationGateway(id, payload, createIdempotencyKey()),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.gateways()],
      'update-gw',
    ),
    testPing: createToastMutation(
      (id: string) => testIntegrationGatewayPing(id, createIdempotencyKey()),
      [],
      'test-ping',
    ),
    testWebhook: createToastMutation(
      (id: string) => testWebhookPing(id, createIdempotencyKey()),
      [],
      'test-wh',
    ),
    createWebhook: createToastMutation(
      (payload: WebhookCreatePayload) => createWebhookEndpoint(payload, createIdempotencyKey()),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.webhooks()],
      'create-wh',
    ),
    deleteWebhook: createToastMutation(
      (id: string) => deleteWebhookEndpoint(id, createIdempotencyKey()),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.webhooks()],
      'delete-wh',
    ),
    retryWebhook: createToastMutation(
      (deliveryId: string) => triggerWebhookRetry(deliveryId, createIdempotencyKey()),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.webhookRetries(), SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.summary()],
      'retry-wh',
    ),
    generateKey: createToastMutation(
      (payload: ApiKeyCreatePayload) => createApiKey(payload, createIdempotencyKey()),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.apiKeys(), SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.summary()],
      'create-key',
    ),
    rotateKey: createToastMutation(
      (keyId: string) => rotateApiKey(keyId, createIdempotencyKey()),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.apiKeys()],
      'rotate-key',
    ),
    revokeKey: createToastMutation(
      (keyId: string) => revokeApiKey(keyId, createIdempotencyKey()),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.apiKeys(), SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.summary()],
      'revoke-key',
    ),
    saveRateLimits: createToastMutation(
      (payload: RateLimitPolicy) => updateRateLimits(payload, createIdempotencyKey()),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.rateLimits()],
      'rate-limits',
    ),
    toggleEntitlement: createToastMutation(
      ({ planId, providerKey, enabled }: { planId: string; providerKey: string; enabled: boolean }) =>
        updatePlanEntitlement(planId, providerKey, enabled, createIdempotencyKey()),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.entitlements()],
      'entitlement',
    ),
  };
}
