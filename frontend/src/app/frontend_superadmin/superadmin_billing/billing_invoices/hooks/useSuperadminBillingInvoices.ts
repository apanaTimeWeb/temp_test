// RESPONSIBILITY: TanStack Query orchestration and idempotent mutations for billing_invoices.
// DATA FLOW: superadmin_billing_invoices.api.ts -> useSuperadminBillingInvoices.ts -> SuperadminBillingInvoicesPageClient
import { useRef, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  fetchBillingInvoices,
  createBillingInvoice,
  issueCreditNote,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api';
import { SUPERADMIN_BILLING_INVOICES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.query_keys';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';

function normalizeBillingInvoice(raw: unknown): SuperadminBillingInvoiceSample | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const rawId = typeof r.id === 'string' ? r.id.trim() : '';
  const invoiceNumber = typeof r.invoiceNumber === 'string' ? r.invoiceNumber.trim() : '';
  const displayId = invoiceNumber || rawId;
  if (!displayId) return null;
  const gatewayRaw = typeof r.gateway === 'string' ? r.gateway : undefined;
  const gateway =
    gatewayRaw === 'Razorpay' || gatewayRaw === 'Stripe' || gatewayRaw === 'UPI' || gatewayRaw === 'Direct Transfer'
      ? gatewayRaw
      : undefined;
  return {
    ...(r as unknown as SuperadminBillingInvoiceSample),
    id: displayId,
    backendId: rawId || displayId,
    invoiceNumber: invoiceNumber || undefined,
    gateway,
  };
}

function toCreateInvoicePayload(inv: SuperadminBillingInvoiceSample): Record<string, unknown> {
  const shortDigits = String(
    1000 + (parseInt(createIdempotencyKey().replace(/-/g, '').slice(0, 6), 16) % 9000),
  );
  const isUuid = typeof inv.libraryId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(inv.libraryId.trim());
  return {
    invoiceId: /^INV-2026-\d{4}$/.test(inv.id) ? inv.id : `INV-2026-${shortDigits}`,
    ...(isUuid ? { libraryId: inv.libraryId!.trim() } : {}),
    tenant: inv.tenant,
    ...(inv.legalName ? { legalName: inv.legalName } : {}),
    ...(inv.billingAddress ? { billingAddress: inv.billingAddress } : {}),
    ...(inv.cityStatePin ? { cityStatePin: inv.cityStatePin } : {}),
    ...(inv.gst && inv.gst.trim().length === 15 ? { gst: inv.gst.trim() } : {}),
    subtotal: Number(inv.subtotal || inv.amount || 1),
    discount: Number(inv.discount || 0),
    taxType: (inv.igst ?? 0) > 0 ? 'inter' : 'intra',
    method: inv.method || 'UPI',
    status: inv.status || 'Pending',
    billingCycle: inv.billingCycle === 'Annual' || (inv.billingCycle as string) === 'Yearly' ? 'Annual' : 'Monthly',
    ...(inv.email ? { email: inv.email } : {}),
    ...(inv.phone ? { phone: inv.phone } : {}),
  };
}

export function useSuperadminBillingInvoices() {
  const queryClient = useQueryClient();
  const createKeyRef = useRef<string | null>(null);
  const creditNoteKeyRef = useRef<string | null>(null);

  const invoicesQuery = useQuery({
    queryKey: SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.lists(),
    queryFn: async () => {
      const res = await fetchBillingInvoices({ limit: 100 });
      if (!res.success) {
        throw new Error(res.message || 'Failed to load billing invoices');
      }
      const items = extractSuperadminArray(res) ?? [];
      return items.map(normalizeBillingInvoice).filter((x): x is SuperadminBillingInvoiceSample => x !== null);
    },
  });

  const createMutation = useMutation({
    mutationFn: async (inv: SuperadminBillingInvoiceSample) => {
      if (!createKeyRef.current) createKeyRef.current = createIdempotencyKey();
      const res = await createBillingInvoice(toCreateInvoicePayload(inv), createKeyRef.current);
      if (!res.success) throw new Error(res.message || 'Failed to create billing invoice');
      return { res, inv };
    },
    onSuccess: ({ inv }) => {
      createKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.all });
      toast.success(`Created Platform Tax Invoice ${inv.id} for ${inv.tenant}`, { id: 'superadmin:billing_invoices:create-success' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to create billing invoice', { id: 'superadmin:billing_invoices:create-error' });
    },
  });

  const creditNoteMutation = useMutation({
    mutationFn: async (params: { invoiceId: string; cnId: string; amount: number; reason: string }) => {
      if (!creditNoteKeyRef.current) creditNoteKeyRef.current = createIdempotencyKey();
      const res = await issueCreditNote(
        {
          invoiceId: params.invoiceId,
          creditAmount: Math.max(1, Number(params.amount) || 1),
          reason: params.reason.trim().length >= 3 ? params.reason.trim() : 'Billing adjustment credit note',
        },
        creditNoteKeyRef.current,
      );
      if (!res.success) throw new Error(res.message || 'Failed to issue credit note');
      return params;
    },
    onSuccess: ({ cnId, amount, reason }) => {
      creditNoteKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.all });
      toast.success(`Issued Credit Note ${cnId} for ₹${amount.toLocaleString('en-IN')} (${reason})`, { id: 'superadmin:billing_invoices:credit-note-success' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to issue credit note', { id: 'superadmin:billing_invoices:credit-note-error' });
    },
  });

  const handleCreateInvoice = useCallback(async (inv: SuperadminBillingInvoiceSample) => {
    createKeyRef.current = createIdempotencyKey();
    await createMutation.mutateAsync(inv);
  }, [createMutation]);

  const handleIssueCreditNote = useCallback(async (params: { invoiceId: string; cnId: string; amount: number; reason: string }) => {
    creditNoteKeyRef.current = createIdempotencyKey();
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
    isCreating: createMutation.isPending,
    isIssuingCreditNote: creditNoteMutation.isPending,
  };
}
