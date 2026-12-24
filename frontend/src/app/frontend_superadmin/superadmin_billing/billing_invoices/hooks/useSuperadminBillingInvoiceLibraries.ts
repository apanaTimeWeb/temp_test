// RESPONSIBILITY: Query hook hydrating registered library tenants for billing_invoices creation modal.
// DATA FLOW: superadmin_billing_invoices.api.ts -> useSuperadminBillingInvoiceLibraries.ts -> CreateInvoiceModal
'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getCurrentUser } from '@/lib/auth';
import { fetchBillingInvoiceLibraries } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api';
import {
  SUPERADMIN_BILLING_INVOICES_QUERY_KEYS,
  type BillingInvoicesQueryScope,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.query_keys';
import type { LibraryTenantOption } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import { unwrapBillingInvoicesArray } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesEnvelope';
import { BillingInvoicesRequestError } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesError';

function readSessionScope(): BillingInvoicesQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

function mapLibraryTenantOption(raw: unknown): LibraryTenantOption | null {
  const rec = (raw ?? {}) as Record<string, unknown>;
  const name = String(rec.name ?? '').trim();
  if (!name) return null;
  const city = String(rec.city ?? rec.location ?? '').trim();
  const state = String(rec.state ?? '').trim();
  const postalCode = String(rec.postalCode ?? '').trim();
  const cityState = [city, state].filter(Boolean).join(', ');
  const cityStatePin = cityState && postalCode ? `${cityState} - ${postalCode}` : cityState || postalCode;

  return {
    ...(rec.id ? { id: String(rec.id) } : {}),
    name,
    legalName: String(rec.legalName ?? rec.legalBusinessName ?? name),
    gst: String(rec.gstin ?? rec.gst ?? ''),
    billingAddress: String(rec.address ?? rec.billingAddress ?? ''),
    cityStatePin,
    email: String(rec.email ?? ''),
    phone: String(rec.phone ?? rec.contactNumber ?? ''),
    defaultTaxType: 'intra',
  };
}

export function useSuperadminBillingInvoiceLibraries(enabled: boolean) {
  const scope = useMemo(() => readSessionScope(), []);
  const query = useQuery({
    queryKey: SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scopedLibraries(scope),
    enabled,
    queryFn: async (): Promise<LibraryTenantOption[]> => {
      const res = await fetchBillingInvoiceLibraries();
      if (!res.success) {
        throw new BillingInvoicesRequestError('Failed to load library tenants', res.statusCode, res.errorCode);
      }
      const items = unwrapBillingInvoicesArray(res) ?? [];
      return items.map(mapLibraryTenantOption).filter((x): x is LibraryTenantOption => x !== null);
    },
  });

  return {
    tenants: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}
