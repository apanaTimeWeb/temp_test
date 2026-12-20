// RESPONSIBILITY: TanStack Query orchestration, session-scoped keys, and retry-safe idempotent mutations for billing_invoices.
// DATA FLOW: superadmin_billing_invoices.api.ts -> useSuperadminBillingInvoices.ts -> SuperadminBillingInvoicesPageClient
'use client';

import { useCallback, useMemo, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import {
  createBillingInvoice,
  fetchBillingInvoices,
  issueCreditNote,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api';
import {
  SUPERADMIN_BILLING_INVOICES_QUERY_KEYS,
  type BillingInvoicesQueryScope,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.query_keys';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import { unwrapBillingInvoicesArray } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesEnvelope';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesFormatters';
import {
  normalizeBillingInvoice,
  toCreateInvoicePayload,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesMappers';

function readSessionScope(): BillingInvoicesQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminBillingInvoices() {
  const queryClient = useQueryClient();
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();
  const scope = useMemo(() => readSessionScope(), []);
  const createKeyRef = useRef<string | null>(null);
  const creditNoteKeyRef = useRef<string | null>(null);
  const listFilters = useMemo(() => ({ limit: 100 }), []);

  const invoicesQuery = useQuery({
    queryKey: SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scopedList(scope, listFilters),
    queryFn: async () => {
      const res = await fetchBillingInvoices(listFilters);
      if (!res.success) throw new Error(res.message || 'Failed to load billing invoices');
      const items = unwrapBillingInvoicesArray(res) ?? [];
      return items.map(normalizeBillingInvoice).filter((x): x is SuperadminBillingInvoiceSample => x !== null);
    },
  });

  const invalidateScope = () =>
    void queryClient.invalidateQueries({ queryKey: SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scopedAll(scope) });

  const createMutation = useMutation({
    mutationFn: async (inv: SuperadminBillingInvoiceSample) => {
      const key = createKeyRef.current ?? createIdempotencyKey();
      createKeyRef.current = key;
      const res = await createBillingInvoice(toCreateInvoicePayload(inv), key);
      if (!res.success) throw new Error(res.message || 'Failed to create billing invoice');
      return { res, inv };
    },
    onSuccess: ({ inv }) => {
      createKeyRef.current = null;
      invalidateScope();
      toast.success(tCopy('INVOICES.TOAST_CREATE_OK', { id: inv.id, tenant: inv.tenant }), { id: 'superadmin:billing_invoices:create-success' });
    },
    onError: () => {
      toast.error(tCopy('INVOICES.TOAST_CREATE_ERR'), { id: 'superadmin:billing_invoices:create-error' });
    },
  });

  const creditNoteMutation = useMutation({
    mutationFn: async (params: { invoiceId: string; cnId: string; amount: number; reason: string }) => {
      const key = creditNoteKeyRef.current ?? createIdempotencyKey();
      creditNoteKeyRef.current = key;
      const reason = params.reason.trim().slice(0, 500);
      const res = await issueCreditNote(
        {
          invoiceId: params.invoiceId,
          creditAmount: Math.max(1, Number(params.amount) || 1),
          reason: reason.length >= 3 ? reason : 'Billing adjustment credit note',
        },
        key,
      );
      if (!res.success) throw new Error(res.message || 'Failed to issue credit note');
      return params;
    },
    onSuccess: ({ cnId, amount, reason }) => {
      creditNoteKeyRef.current = null;
      invalidateScope();
      const formatted = FormatCurrency(Math.round(amount * 100), 'INR', locale);
      toast.success(tCopy('INVOICES.TOAST_CREDIT_NOTE_OK', { id: cnId, amount: formatted, reason }), { id: 'superadmin:billing_invoices:credit-note-success' });
    },
    onError: () => {
      toast.error(tCopy('INVOICES.TOAST_CREDIT_NOTE_ERR'), { id: 'superadmin:billing_invoices:credit-note-error' });
    },
  });

  const handleCreateInvoice = useCallback(async (inv: SuperadminBillingInvoiceSample) => {
    await createMutation.mutateAsync(inv);
  }, [createMutation]);

  const handleIssueCreditNote = useCallback(async (params: { invoiceId: string; cnId: string; amount: number; reason: string }) => {
    await creditNoteMutation.mutateAsync(params);
  }, [creditNoteMutation]);

  return {
    invoices: invoicesQuery.data ?? [],
    isLoading: invoicesQuery.isPending,
    isFetching: invoicesQuery.isFetching,
    isError: invoicesQuery.isError,
    error: invoicesQuery.error,
    refetch: invoicesQuery.refetch,
    handleCreateInvoice,
    handleIssueCreditNote,
    resetCreateIntent: useCallback(() => { createKeyRef.current = null; }, []),
    resetCreditNoteIntent: useCallback(() => { creditNoteKeyRef.current = null; }, []),
    isCreating: createMutation.isPending,
    isIssuingCreditNote: creditNoteMutation.isPending,
  };
}
