// hooks/useSuperadminIntegrationsQueries.ts
// Sub-hook isolating session-scoped TanStack Query v5 queries for integrations overview.
'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { ApiResponse } from '@/lib/api';
import {
  fetchIntegrationGateways,
  fetchIntegrationLogs,
  fetchIntegrationSummary,
  fetchPlanEntitlements,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api';
import {
  fetchWebhookEndpoints,
  fetchWebhookRetries,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_webhooks_keys.api';
import {
  fetchApiKeys,
  fetchRateLimits,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_api_keys.api';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.query_keys';
import { readIntegrationsScope } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_overviewEnvelope';

async function assertSuccess<T>(promise: Promise<ApiResponse<T>>, fallback: string): Promise<ApiResponse<T>> {
  const res = await promise;
  if (res && typeof res === 'object' && 'success' in res) {
    if (!res.success) throw new Error(fallback);
    return res;
  }
  return { success: true, message: '', data: res as unknown as T, requestId: '' };
}

export function useSuperadminIntegrationsQueries() {
  const t = useTranslations('SUPERADMIN_INTEGRATIONS.COPY');
  const scope = useMemo(() => readIntegrationsScope(), []);
  const errMsg = t('LOAD_ERROR');
  const summaryQuery = useQuery({ queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedSummary(scope), queryFn: () => assertSuccess(fetchIntegrationSummary(), errMsg), staleTime: 60000 });
  const gatewaysQuery = useQuery({ queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedGateways(scope), queryFn: () => assertSuccess(fetchIntegrationGateways(), errMsg), staleTime: 60000 });
  const webhooksQuery = useQuery({ queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedWebhooks(scope), queryFn: () => assertSuccess(fetchWebhookEndpoints(), errMsg), staleTime: 60000 });
  const webhookRetriesQuery = useQuery({ queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedWebhookRetries(scope), queryFn: () => assertSuccess(fetchWebhookRetries(), errMsg), staleTime: 30000 });
  const apiKeysQuery = useQuery({ queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedApiKeys(scope), queryFn: () => assertSuccess(fetchApiKeys(), errMsg), staleTime: 60000 });
  const rateLimitsQuery = useQuery({ queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedRateLimits(scope), queryFn: () => assertSuccess(fetchRateLimits(), errMsg), staleTime: 60000 });
  const logsQuery = useQuery({ queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedLogs(scope), queryFn: () => assertSuccess(fetchIntegrationLogs(), errMsg), staleTime: 30000 });
  const entitlementsQuery = useQuery({ queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedEntitlements(scope), queryFn: () => assertSuccess(fetchPlanEntitlements(), errMsg), staleTime: 60000 });

  return {
    summary: summaryQuery.data?.data,
    rawGateways: gatewaysQuery.data?.data ?? [],
    webhooks: webhooksQuery.data?.data ?? [],
    webhookRetries: webhookRetriesQuery.data?.data ?? [],
    apiKeys: apiKeysQuery.data?.data ?? [],
    rateLimits: rateLimitsQuery.data?.data,
    logs: logsQuery.data?.data ?? [],
    entitlements: entitlementsQuery.data?.data ?? [],
    isPending: gatewaysQuery.isPending || summaryQuery.isPending,
    isError: gatewaysQuery.isError || summaryQuery.isError,
    refetchAll: () => {
      void summaryQuery.refetch();
      void gatewaysQuery.refetch();
      void webhooksQuery.refetch();
      void webhookRetriesQuery.refetch();
      void apiKeysQuery.refetch();
      void rateLimitsQuery.refetch();
      void logsQuery.refetch();
      void entitlementsQuery.refetch();
    },
  };
}
