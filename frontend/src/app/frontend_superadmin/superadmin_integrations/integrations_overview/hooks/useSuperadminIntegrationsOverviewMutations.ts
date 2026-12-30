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
import {
  IntegrationsOverviewRequestError,
  formatIntegrationsOverviewErrorTag,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/SuperadminIntegrationsOverviewError';
import type {
  ApiKeyCreatePayload,
  GatewayUpdatePayload,
  RateLimitPolicy,
  WebhookCreatePayload,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

async function assertMutationSuccess<T>(promise: Promise<ApiResponse<T>>): Promise<ApiResponse<T>> {
  const res = await promise;
  if (!res.success) {
    const serverMsg = (typeof res.message === 'string' && res.message.trim()) || (typeof res.error === 'string' && res.error.trim()) || 'Operation failed';
    throw new IntegrationsOverviewRequestError(serverMsg, res.statusCode, res.errorCode);
  }
  return res;
}

export function useSuperadminIntegrationsOverviewMutations() {
  const t = useTranslations('SUPERADMIN_INTEGRATIONS');
  const queryClient = useQueryClient();
  const scope = useMemo(() => readIntegrationsScope(), []);
  const intentKeysRef = useRef<Map<string, string>>(new Map());

  const useToastMutation = <TArgs, TData>(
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
      onSuccess: () => {
        invalidateKeys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
        toast.success(t('COPY.MUTATION_SUCCESS'), { id: `${toastId}-success` });
      },
      onError: (err) => {
        const msg = err instanceof Error && err.message && err.message !== 'Operation failed'
          ? err.message
          : t('COPY.MUTATION_ERROR');
        toast.error(`${msg}${formatIntegrationsOverviewErrorTag(err)}`, { id: `${toastId}-error` });
      },
    });

  return {
    toggleGateway: useToastMutation(
      ({ id, enabled }: { id: string; enabled: boolean }, key) => toggleIntegrationGateway(id, enabled, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedGateways(scope), SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedSummary(scope)],
      'toggle-gw',
    ),
    updateGateway: useToastMutation(
      ({ id, payload }: { id: string; payload: GatewayUpdatePayload }, key) => updateIntegrationGateway(id, payload, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedGateways(scope)],
      'update-gw',
    ),
    testPing: useToastMutation((id: string, key) => testIntegrationGatewayPing(id, key), [], 'test-ping'),
    testWebhook: useToastMutation((id: string, key) => testWebhookPing(id, key), [], 'test-wh'),
    createWebhook: useToastMutation(
      (payload: WebhookCreatePayload, key) => createWebhookEndpoint(payload, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedWebhooks(scope)],
      'create-wh',
    ),
    deleteWebhook: useToastMutation(
      (id: string, key) => deleteWebhookEndpoint(id, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedWebhooks(scope)],
      'delete-wh',
    ),
    retryWebhook: useToastMutation(
      (deliveryId: string, key) => triggerWebhookRetry(deliveryId, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedWebhookRetries(scope), SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedSummary(scope)],
      'retry-wh',
    ),
    generateKey: useToastMutation(
      (payload: ApiKeyCreatePayload, key) => createApiKey(payload, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedApiKeys(scope), SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedSummary(scope)],
      'create-key',
    ),
    rotateKey: useToastMutation(
      (keyId: string, key) => rotateApiKey(keyId, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedApiKeys(scope)],
      'rotate-key',
    ),
    revokeKey: useToastMutation(
      (keyId: string, key) => revokeApiKey(keyId, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedApiKeys(scope), SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedSummary(scope)],
      'revoke-key',
    ),
    saveRateLimits: useToastMutation(
      (payload: RateLimitPolicy, key) => updateRateLimits(payload, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedRateLimits(scope)],
      'rate-limits',
    ),
    toggleEntitlement: useToastMutation(
      ({ planId, providerKey, enabled }: { planId: string; providerKey: string; enabled: boolean }, key) =>
        updatePlanEntitlement(planId, providerKey, enabled, key),
      [SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedEntitlements(scope)],
      'entitlement',
    ),
  };
}
