'use client';
// RESPONSIBILITY: Idempotent fine waive/collect mutations, server-authorized CSV export, and receipt share handlers.

import {
  collectManagerFine,
  exportManagerFinesReport,
  waiveManagerFine,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.api';
import { MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.query_keys';
import type { ManagerReceiptRecord } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage';
import {
  shareReceiptViaEmail,
  shareReceiptViaSms,
  shareReceiptViaWhatsApp,
  triggerFinesCsvDownload,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsExportAndShare';
import { createIdempotencyKey } from '@/lib/api';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { toast } from '@/lib/toast';

export class FinesPaymentsRequestError extends Error {
  constructor(readonly statusCode: number, readonly errorCode: string, readonly serverMessage?: string) {
    super(serverMessage || errorCode);
    this.name = 'FinesPaymentsRequestError';
  }
}

interface UseFinesMutationsParams {
  activeTab: string;
  tableSearchQuery: string;
  timeHorizon: 'all' | 'today' | 'this_week' | 'this_month' | 'custom';
  customStartDate: string;
  customEndDate: string;
  fineTypeFilter: string;
  timeHorizonLabel: string;
  formatCurrency: (n: number) => string;
  resolveError: (err: unknown, fallback: 'LOAD_FAILED' | 'WAIVE_FAILED' | 'COLLECT_FAILED') => string;
}

export function useManagerFinanceFinesPaymentsMutations({
  activeTab,
  tableSearchQuery,
  timeHorizon,
  customStartDate,
  customEndDate,
  fineTypeFilter,
  formatCurrency,
  resolveError,
}: UseFinesMutationsParams) {
  const queryClient = useQueryClient();
  const waiveKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const collectKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const waiveMutation = useMutation({
    mutationFn: async (vars: { id: string; reason: string; waiveAmountMinor?: number }) => {
      const fp = `${vars.id}|${vars.waiveAmountMinor ?? ''}|${vars.reason}`;
      if (waiveKeyRef.current?.fp !== fp) waiveKeyRef.current = { fp, key: createIdempotencyKey() };
      const res = await waiveManagerFine(vars.id, { reason: vars.reason, waiveAmountMinor: vars.waiveAmountMinor }, waiveKeyRef.current.key);
      if (!res.success) throw new FinesPaymentsRequestError(res.statusCode, res.errorCode || 'WAIVE_FAILED', res.message);
      return res.data;
    },
    onSuccess: async () => {
      waiveKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS.all });
    },
    onError: (err) => toast.error(resolveError(err, 'WAIVE_FAILED'), { id: 'fines-payments-waive-error' }),
  });

  const collectMutation = useMutation({
    mutationFn: async (vars: { id: string; amountPaidMinor: number; paymentMode: string; referenceId?: string }) => {
      const fp = `${vars.id}|${vars.amountPaidMinor}|${vars.paymentMode}|${vars.referenceId ?? ''}`;
      if (collectKeyRef.current?.fp !== fp) collectKeyRef.current = { fp, key: createIdempotencyKey() };
      const res = await collectManagerFine(
        vars.id,
        { amountPaidMinor: vars.amountPaidMinor, paymentMode: vars.paymentMode, referenceId: vars.referenceId },
        collectKeyRef.current.key,
      );
      if (!res.success) throw new FinesPaymentsRequestError(res.statusCode, res.errorCode || 'COLLECT_FAILED', res.message);
      return res.data;
    },
    onSuccess: async () => {
      collectKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS.all });
    },
    onError: (err) => toast.error(resolveError(err, 'COLLECT_FAILED'), { id: 'fines-payments-collect-error' }),
  });

  const handleExportPendingFinesCsv = useCallback(async () => {
    const statusParam = activeTab === 'partiallyPaid' ? 'PARTIAL' : activeTab === 'pending' ? 'PENDING' : undefined;
    const res = await exportManagerFinesReport({
      kind: 'fines',
      status: statusParam,
      fineType: fineTypeFilter !== 'all' ? fineTypeFilter : undefined,
      timeHorizon,
      fromDate: timeHorizon === 'custom' ? customStartDate || undefined : undefined,
      toDate: timeHorizon === 'custom' ? customEndDate || undefined : undefined,
      search: tableSearchQuery.trim() || undefined,
    });
    if (!res.success) {
      toast.error(resolveError(new FinesPaymentsRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED'), 'LOAD_FAILED'), { id: 'fines-export-error' });
      return;
    }
    triggerFinesCsvDownload(res.data.filename, res.data.csv);
    toast.success(`Exported ${res.data.count} fines via server export.`, { id: 'fines-export-pending' });
  }, [activeTab, fineTypeFilter, timeHorizon, customStartDate, customEndDate, tableSearchQuery, resolveError]);

  const handleExportPaymentsCsv = useCallback(async (toastId: string, label: string) => {
    const res = await exportManagerFinesReport({
      kind: 'payments',
      timeHorizon,
      fromDate: timeHorizon === 'custom' ? customStartDate || undefined : undefined,
      toDate: timeHorizon === 'custom' ? customEndDate || undefined : undefined,
      search: tableSearchQuery.trim() || undefined,
    });
    if (!res.success) {
      toast.error(resolveError(new FinesPaymentsRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED'), 'LOAD_FAILED'), { id: `${toastId}-error` });
      return;
    }
    triggerFinesCsvDownload(res.data.filename, res.data.csv);
    toast.success(`Exported ${res.data.count} ${label} via server export.`, { id: toastId });
  }, [timeHorizon, customStartDate, customEndDate, tableSearchQuery, resolveError]);

  const handleExportHistoryCsv = useCallback(async () => {
    const res = await exportManagerFinesReport({
      kind: 'fines',
      status: 'PAID',
      fineType: fineTypeFilter !== 'all' ? fineTypeFilter : undefined,
      timeHorizon,
      fromDate: timeHorizon === 'custom' ? customStartDate || undefined : undefined,
      toDate: timeHorizon === 'custom' ? customEndDate || undefined : undefined,
      search: tableSearchQuery.trim() || undefined,
    });
    if (!res.success) {
      toast.error(resolveError(new FinesPaymentsRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED'), 'LOAD_FAILED'), { id: 'fines-export-history-error' });
      return;
    }
    triggerFinesCsvDownload(res.data.filename, res.data.csv);
    toast.success(`Exported ${res.data.count} paid fines via server export.`, { id: 'fines-export-history' });
  }, [fineTypeFilter, timeHorizon, customStartDate, customEndDate, tableSearchQuery, resolveError]);

  return {
    waiveFine: waiveMutation.mutateAsync,
    collectFine: collectMutation.mutateAsync,
    isWaiving: waiveMutation.isPending,
    isCollecting: collectMutation.isPending,
    handleExportPendingFinesCsv,
    handleExportReceiptsCsv: () => void handleExportPaymentsCsv('fines-export-receipts', 'receipts'),
    handleExportHistoryCsv: () => void handleExportHistoryCsv(),
    handleShareWhatsApp: (r: ManagerReceiptRecord) => shareReceiptViaWhatsApp(r, formatCurrency),
    handleShareEmail: (r: ManagerReceiptRecord) => shareReceiptViaEmail(r, formatCurrency),
    handleShareSms: shareReceiptViaSms,
  };
}
