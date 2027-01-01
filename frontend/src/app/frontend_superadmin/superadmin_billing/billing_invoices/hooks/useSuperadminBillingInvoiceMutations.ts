// RESPONSIBILITY: Retry-safe idempotent mutations (Create, Mark Paid, Auto-Generate, Credit Note) for billing_invoices (Rule 75 split).
// DATA FLOW: superadmin_billing_invoices.api.ts -> useSuperadminBillingInvoiceMutations.ts -> useSuperadminBillingInvoices.ts
'use client';

import { useCallback, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  createBillingInvoice, issueCreditNote, runAutoInvoiceGeneration, updateBillingInvoice,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api';
import { SUPERADMIN_BILLING_INVOICES_QUERY_KEYS, type BillingInvoicesQueryScope } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.query_keys';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import type { AutoGenerateResult } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesAutoGenerateModal';
import { unwrapBillingInvoicesObject } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesEnvelope';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesFormatters';
import { toCreateInvoicePayload } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesMappers';
import {
  BillingInvoicesRequestError,
  formatBillingInvoicesErrorTag,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesError';

export function useSuperadminBillingInvoiceMutations(scope: BillingInvoicesQueryScope) {
  const queryClient = useQueryClient();
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();
  const createKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const creditNoteKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const markPaidKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const autoGenKeyRef = useRef<{ sig: string; key: string } | null>(null);

  const invalidateScope = useCallback(
    () => void queryClient.invalidateQueries({ queryKey: SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scopedAll(scope) }),
    [queryClient, scope],
  );

  const createMutation = useMutation({
    mutationFn: async (inv: SuperadminBillingInvoiceSample) => {
      const payload = toCreateInvoicePayload(inv);
      const sig = JSON.stringify(payload);
      if (createKeyRef.current?.sig !== sig) createKeyRef.current = { sig, key: createIdempotencyKey() };
      const res = await createBillingInvoice(payload, createKeyRef.current.key);
      if (!res.success) throw new BillingInvoicesRequestError(res.message || 'Failed to create billing invoice', res.statusCode, res.errorCode);
      return { res, inv };
    },
    onSuccess: ({ inv }) => {
      createKeyRef.current = null;
      invalidateScope();
      toast.success(tCopy('INVOICES.TOAST_CREATE_OK', { id: inv.id, tenant: inv.tenant }), { id: 'superadmin:billing_invoices:create-success' });
    },
    onError: (err) => {
      toast.error(`${tCopy('INVOICES.TOAST_CREATE_ERR')}${formatBillingInvoicesErrorTag(err)}`, { id: 'superadmin:billing_invoices:create-error' });
    },
  });

  const markPaidMutation = useMutation({
    mutationFn: async (input: { invoiceId: string; paidAmount: number; method: string; paymentReference: string; expectedRevision?: number }) => {
      const body = {
        status: 'Paid', paidAmount: input.paidAmount, method: input.method,
        offlinePaymentConfirmed: true, paymentReference: input.paymentReference,
        ...(typeof input.expectedRevision === 'number' ? { expectedRevision: input.expectedRevision } : {}),
      };
      const sig = JSON.stringify({ id: input.invoiceId, ...body });
      if (markPaidKeyRef.current?.sig !== sig) markPaidKeyRef.current = { sig, key: createIdempotencyKey() };
      const res = await updateBillingInvoice(input.invoiceId, body, markPaidKeyRef.current.key);
      if (!res.success) throw new BillingInvoicesRequestError(res.message || 'Failed to verify offline payment', res.statusCode, res.errorCode);
      return input;
    },
    onSuccess: (input) => {
      markPaidKeyRef.current = null;
      invalidateScope();
      toast.success(tCopy('INVOICES.TOAST_MARK_PAID_OK', { ref: input.paymentReference }), { id: 'superadmin:billing_invoices:mark-paid-success' });
    },
    onError: (err) => {
      toast.error(`${tCopy('INVOICES.MARK_PAID_ERROR')}${formatBillingInvoicesErrorTag(err)}`, { id: 'superadmin:billing_invoices:mark-paid-error' });
    },
  });

  const autoGenerateMutation = useMutation({
    mutationFn: async (input: { billingMonth: string; dryRun: boolean }): Promise<AutoGenerateResult> => {
      const sig = JSON.stringify(input);
      if (autoGenKeyRef.current?.sig !== sig) autoGenKeyRef.current = { sig, key: createIdempotencyKey() };
      const res = await runAutoInvoiceGeneration(input, autoGenKeyRef.current.key);
      if (!res.success) throw new BillingInvoicesRequestError(res.message || 'Failed to run auto-invoice generation', res.statusCode, res.errorCode);
      const data = unwrapBillingInvoicesObject(res) ?? {};
      return {
        billingMonth: String(data.billingMonth ?? input.billingMonth),
        dryRun: Boolean(data.dryRun),
        createdCount: Number(data.createdCount ?? 0),
        skippedCount: Number(data.skippedCount ?? 0),
        graceDaysApplied: Number(data.graceDaysApplied ?? 7),
        createdInvoiceNumbers: Array.isArray(data.createdInvoiceNumbers) ? data.createdInvoiceNumbers.map(String) : [],
      };
    },
    onSuccess: (result) => {
      autoGenKeyRef.current = null;
      if (!result.dryRun) {
        invalidateScope();
        toast.success(tCopy('INVOICES.TOAST_AUTO_GEN_OK', { created: result.createdCount, skipped: result.skippedCount }), { id: 'superadmin:billing_invoices:auto-gen-success' });
      }
    },
    onError: (err) => {
      toast.error(`${tCopy('INVOICES.AUTO_GEN_ERROR')}${formatBillingInvoicesErrorTag(err)}`, { id: 'superadmin:billing_invoices:auto-gen-error' });
    },
  });

  const creditNoteMutation = useMutation({
    mutationFn: async (input: { invoiceId: string; cnId: string; amount: number; reason: string; expectedRevision?: number }) => {
      const reason = input.reason.trim().slice(0, 500);
      const numericAmt = Number(input.amount);
      if (!Number.isFinite(numericAmt) || numericAmt <= 0) {
        throw new BillingInvoicesRequestError('Credit note amount must be greater than zero', 400, 'INVALID_CREDIT_AMOUNT');
      }
      const body = {
        invoiceId: input.invoiceId,
        creditAmount: numericAmt,
        reason: reason.length >= 3 ? reason : 'Billing adjustment credit note',
        ...(typeof input.expectedRevision === 'number' ? { expectedRevision: input.expectedRevision } : {}),
      };
      const sig = JSON.stringify(body);
      if (creditNoteKeyRef.current?.sig !== sig) creditNoteKeyRef.current = { sig, key: createIdempotencyKey() };
      const res = await issueCreditNote(body, creditNoteKeyRef.current.key);
      if (!res.success) throw new BillingInvoicesRequestError(res.message || 'Failed to issue credit note', res.statusCode, res.errorCode);
      return input;
    },
    onSuccess: ({ cnId, amount, reason }) => {
      creditNoteKeyRef.current = null;
      invalidateScope();
      const formatted = FormatCurrency(Math.round(amount * 100), 'INR', locale);
      toast.success(tCopy('INVOICES.TOAST_CREDIT_NOTE_OK', { id: cnId, amount: formatted, reason }), { id: 'superadmin:billing_invoices:credit-note-success' });
    },
    onError: (err) => {
      toast.error(`${tCopy('INVOICES.TOAST_CREDIT_NOTE_ERR')}${formatBillingInvoicesErrorTag(err)}`, { id: 'superadmin:billing_invoices:credit-note-error' });
    },
  });

  return {
    handleCreateInvoice: useCallback(async (inv: SuperadminBillingInvoiceSample) => { await createMutation.mutateAsync(inv); }, [createMutation]),
    handleMarkPaid: useCallback(async (input: { invoiceId: string; paidAmount: number; method: string; paymentReference: string; expectedRevision?: number }) => { await markPaidMutation.mutateAsync(input); }, [markPaidMutation]),
    handleRunAutoGenerate: useCallback(async (input: { billingMonth: string; dryRun: boolean }) => autoGenerateMutation.mutateAsync(input), [autoGenerateMutation]),
    handleIssueCreditNote: useCallback(async (input: { invoiceId: string; cnId: string; amount: number; reason: string; expectedRevision?: number }) => { await creditNoteMutation.mutateAsync(input); }, [creditNoteMutation]),
    resetCreateIntent: useCallback(() => { createKeyRef.current = null; }, []), resetMarkPaidIntent: useCallback(() => { markPaidKeyRef.current = null; }, []),
    resetAutoGenerateIntent: useCallback(() => { autoGenKeyRef.current = null; }, []), resetCreditNoteIntent: useCallback(() => { creditNoteKeyRef.current = null; }, []),
    isCreating: createMutation.isPending, isMarkingPaid: markPaidMutation.isPending, isAutoGenerating: autoGenerateMutation.isPending, isIssuingCreditNote: creditNoteMutation.isPending,
  };
}
