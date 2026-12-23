// RESPONSIBILITY: TanStack Query orchestration and server-side pagination/filtering for billing_invoices (delegates mutations to useSuperadminBillingInvoiceMutations).
// DATA FLOW: superadmin_billing_invoices.api.ts -> useSuperadminBillingInvoices.ts -> SuperadminBillingInvoicesPageClient
'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getCurrentUser } from '@/lib/auth';
import { fetchBillingInvoices } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api';
import {
  SUPERADMIN_BILLING_INVOICES_QUERY_KEYS,
  type BillingInvoicesQueryScope,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.query_keys';
import type {
  SuperadminBillingInvoiceSample,
  SuperadminBillingInvoicesSummary,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import {
  unwrapBillingInvoicesArray,
  unwrapBillingInvoicesObject,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesEnvelope';
import {
  normalizeBillingInvoice,
  normalizeBillingSummary,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesMappers';
import { BillingInvoicesRequestError } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesError';
import { useSuperadminBillingInvoiceMutations } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoiceMutations';

export interface BillingInvoicesListQueryParams {
  search?: string;
  status?: string;
  method?: string;
  page?: number;
  limit?: number;
}

function readSessionScope(): BillingInvoicesQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminBillingInvoices(params: BillingInvoicesListQueryParams = {}) {
  const scope = useMemo(() => readSessionScope(), []);
  const mutations = useSuperadminBillingInvoiceMutations(scope);

  const listFilters = useMemo(() => ({
    page: params.page ?? 1,
    limit: params.limit ?? 20,
    ...(params.search?.trim() ? { search: params.search.trim() } : {}),
    ...(params.status && params.status !== 'all' ? { status: params.status } : {}),
    ...(params.method && params.method !== 'all' ? { method: params.method } : {}),
  }), [params.page, params.limit, params.search, params.status, params.method]);

  const invoicesQuery = useQuery({
    queryKey: SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scopedList(scope, listFilters),
    queryFn: async (): Promise<{ items: SuperadminBillingInvoiceSample[]; total: number; summary?: SuperadminBillingInvoicesSummary }> => {
      const res = await fetchBillingInvoices(listFilters);
      if (!res.success) throw new BillingInvoicesRequestError('Failed to load billing invoices', res.statusCode, res.errorCode);
      const items = (unwrapBillingInvoicesArray(res) ?? [])
        .map(normalizeBillingInvoice)
        .filter((x): x is SuperadminBillingInvoiceSample => x !== null);
      const obj = unwrapBillingInvoicesObject(res);
      const total = typeof obj?.total === 'number' && Number.isFinite(obj.total) ? obj.total : items.length;
      return { items, total, summary: normalizeBillingSummary(res) };
    },
  });

  return {
    invoices: invoicesQuery.data?.items ?? [],
    total: invoicesQuery.data?.total ?? 0,
    summary: invoicesQuery.data?.summary,
    isLoading: invoicesQuery.isPending,
    isFetching: invoicesQuery.isFetching,
    isError: invoicesQuery.isError,
    error: invoicesQuery.error,
    refetch: invoicesQuery.refetch,
    ...mutations,
  };
}
