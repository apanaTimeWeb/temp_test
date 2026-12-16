// hooks/useSuperadminIntegrationsQueries.ts
// Sub-hook isolating TanStack Query v5 queries for integrations overview.
'use client';

import { useQuery } from '@tanstack/react-query';
import type { ApiResponse } from '@/lib/api';
import {
  fetchApiKeys,
  fetchIntegrationGateways,
  fetchIntegrationLogs,
  fetchIntegrationSummary,
  fetchPlanEntitlements,
  fetchRateLimits,
  fetchWebhookEndpoints,
  fetchWebhookRetries,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.query_keys';

async function assertSuccess<T>(promise: Promise<ApiResponse<T>>): Promise<ApiResponse<T>> {
  const res = await promise;
  if (res && typeof res === 'object' && 'success' in res) {
    if (!res.success) {
      throw new Error(res.message || 'Failed to load integration data');
    }
    return res;
  }
  return {
    success: true,
    message: '',
    data: res as unknown as T,
    requestId: '',
  };
}

export function useSuperadminIntegrationsQueries() {
  const summaryQuery = useQuery({
    queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.summary(),
    queryFn: () => assertSuccess(fetchIntegrationSummary()),
    staleTime: 60000,
  });

  const gatewaysQuery = useQuery({
    queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.gateways(),
    queryFn: () => assertSuccess(fetchIntegrationGateways()),
    staleTime: 60000,
  });

  const webhooksQuery = useQuery({
    queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.webhooks(),
    queryFn: () => assertSuccess(fetchWebhookEndpoints()),
    staleTime: 60000,
  });

  const webhookRetriesQuery = useQuery({
    queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.webhookRetries(),
    queryFn: () => assertSuccess(fetchWebhookRetries()),
    staleTime: 30000,
  });

  const apiKeysQuery = useQuery({
    queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.apiKeys(),
    queryFn: () => assertSuccess(fetchApiKeys()),
    staleTime: 60000,
  });

  const rateLimitsQuery = useQuery({
    queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.rateLimits(),
    queryFn: () => assertSuccess(fetchRateLimits()),
    staleTime: 60000,
  });

  const logsQuery = useQuery({
    queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.logs(),
    queryFn: () => assertSuccess(fetchIntegrationLogs()),
    staleTime: 30000,
  });

  const entitlementsQuery = useQuery({
    queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.entitlements(),
    queryFn: () => assertSuccess(fetchPlanEntitlements()),
    staleTime: 60000,
  });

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
