// hooks/useSuperadminIntegrationsOverviewMutations.ts
// Mutation hooks attaching retry-safe intent-scoped idempotency keys, scoped cache invalidations, and deduplicated toasts.
'use client';

import { useMemo, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { createIdempotencyKey, type ApiResponse } from '@/lib/api';
import {
  testIntegrationGatewayPing,
  toggleIntegrationGateway,
  updateIntegrationGateway,
  updatePlanEntitlement,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api';
import {
  createWebhookEndpoint,
  deleteWebhookEndpoint,
  testWebhookPing,
  triggerWebhookRetry,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_webhooks_keys.api';
import {
  createApiKey,
  revokeApiKey,
  rotateApiKey,
  updateRateLimits,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_api_keys.api';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.query_keys';
import { readIntegrationsScope } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_overviewEnvelope';
import type {
  ApiKeyCreatePayload,
  GatewayUpdatePayload,
  RateLimitPolicy,
  WebhookCreatePayload,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

async function assertMutationSuccess<T>(promise: Promise<ApiResponse<T>>): Promise<ApiResponse<T>> {
  const res = await promise;
  if (!res.success) throw new Error(res.message || 'Operation failed');
  return res;
}

export function useSuperadminIntegrationsOverviewMutations() {
  const t = useTranslations('SUPERADMIN_INTEGRATIONS');
  const queryClient = useQueryClient();
  const scope = useMemo(() => readIntegrationsScope(), []);
  const intentKeysRef = useRef<Map<string, string>>(new Map());

  const createToastMutation = <TArgs, TData>(
    fn: (args: TArgs, key: string) => Promise<ApiResponse<TData>>,
    invalidateKeys: readonly (readonly unknown[])[],
    toastId: string,
  ) =>
    useMutation({
      mutationFn: (args: TArgs) => {
        const intent = `${toastId}:${JSON.stringify(args)}`;
        const key = intentKeysRef.current.get(intent) ?? createIdempotencyKey();
        intentKeysRef.current.set(intent, key);
        return assertMutationSuccess(fn(args, key)).then((res) => {
          intentKeysRef.current.delete(intent);
          return res;
        });
      },
      onSuccess: (res) => {
        invalidateKeys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
        toast.success(res.message, { id: `${toastId}-success` });
      },
      onError: () => toast.error(t('COPY.MUTATION_ERROR'), { id: `${toastId}-error` }),
    });

  return {
    toggleGateway: createToastMutation(
      ({ id, enabled }: { id: string; enabled: boolean }, key) => toggleIntegrationGateway(id, enabled, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedGateways(scope), SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedSummary(scope)],
      'toggle-gw',
    ),
    updateGateway: createToastMutation(
      ({ id, payload }: { id: string; payload: GatewayUpdatePayload }, key) => updateIntegrationGateway(id, payload, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedGateways(scope)],
      'update-gw',
    ),
    testPing: createToastMutation((id: string, key) => testIntegrationGatewayPing(id, key), [], 'test-ping'),
    testWebhook: createToastMutation((id: string, key) => testWebhookPing(id, key), [], 'test-wh'),
    createWebhook: createToastMutation(
      (payload: WebhookCreatePayload, key) => createWebhookEndpoint(payload, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedWebhooks(scope)],
      'create-wh',
    ),
    deleteWebhook: createToastMutation(
      (id: string, key) => deleteWebhookEndpoint(id, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedWebhooks(scope)],
      'delete-wh',
    ),
    retryWebhook: createToastMutation(
      (deliveryId: string, key) => triggerWebhookRetry(deliveryId, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedWebhookRetries(scope), SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedSummary(scope)],
      'retry-wh',
    ),
    generateKey: createToastMutation(
      (payload: ApiKeyCreatePayload, key) => createApiKey(payload, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedApiKeys(scope), SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedSummary(scope)],
      'create-key',
    ),
    rotateKey: createToastMutation(
      (keyId: string, key) => rotateApiKey(keyId, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedApiKeys(scope)],
      'rotate-key',
    ),
    revokeKey: createToastMutation(
      (keyId: string, key) => revokeApiKey(keyId, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedApiKeys(scope), SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedSummary(scope)],
      'revoke-key',
    ),
    saveRateLimits: createToastMutation(
      (payload: RateLimitPolicy, key) => updateRateLimits(payload, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedRateLimits(scope)],
      'rate-limits',
    ),
    toggleEntitlement: createToastMutation(
      ({ planId, providerKey, enabled }: { planId: string; providerKey: string; enabled: boolean }, key) =>
        updatePlanEntitlement(planId, providerKey, enabled, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedEntitlements(scope)],
      'entitlement',
    ),
  };
}
