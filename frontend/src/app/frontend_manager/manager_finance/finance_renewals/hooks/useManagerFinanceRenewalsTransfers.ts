'use client';
// RESPONSIBILITY: Coordinates plan-gated server CSV export and idempotent bulk CSV import for finance_renewals.

import {
  exportManagerRenewalsReport,
  importManagerRenewalsCsv,
} from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.api';
import { downloadServerRenewalsCsv } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsCsv';
import { createIdempotencyKey } from '@/lib/api';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { StatusCodes } from 'http-status-codes';
import { useCallback, useRef } from 'react';

function safeTransferError(res: { message?: string; statusCode?: number; errorCode?: string }, fallback: string): string {
  const code = res.statusCode ?? 0;
  if (code >= StatusCodes.BAD_REQUEST && code < StatusCodes.INTERNAL_SERVER_ERROR && code !== StatusCodes.UNAUTHORIZED && res.errorCode !== 'INVALID_RESPONSE_SCHEMA') {
    return resolveSafeApiErrorMessage(res.message, code, fallback);
  }
  return fallback;
}

interface UseRenewalsTransfersParams {
  filter: string;
  searchQuery: string;
  planFilter?: string;
  shiftFilter?: string;
  dueFilter?: string;
  dateFrom?: string;
  dateTo?: string;
  refetch: () => Promise<unknown>;
  setFeedbackMsg: (msg: string | null) => void;
}

export function useManagerFinanceRenewalsTransfers({
  filter,
  searchQuery,
  planFilter,
  shiftFilter,
  dueFilter,
  dateFrom,
  dateTo,
  refetch,
  setFeedbackMsg,
}: UseRenewalsTransfersParams) {
  const importKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const handleExportCsv = useCallback(async () => {
    const res = await exportManagerRenewalsReport({
      filter,
      search: searchQuery.trim() || undefined,
      plan: planFilter && planFilter !== 'all' ? planFilter : undefined,
      shift: shiftFilter && shiftFilter !== 'all' ? shiftFilter : undefined,
      due: dueFilter === 'due_only' ? 'due_only' : undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    });
    if (!res.success) {
      setFeedbackMsg(safeTransferError(res, 'CSV export failed or requires export plan entitlement.'));
      return;
    }
    downloadServerRenewalsCsv(res.data.filename, res.data.csv);
    setFeedbackMsg(`Exported ${res.data.count} renewal records via server export.`);
  }, [filter, searchQuery, planFilter, shiftFilter, dueFilter, dateFrom, dateTo, setFeedbackMsg]);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.csv') || /\.(php|phtml|exe|sh|bat|cmd|ps1|js|mjs|vbs|dll|scr)\./i.test(lowerName)) {
      setFeedbackMsg('Only safe .csv files are allowed for renewal imports.');
      return;
    }
    if (file.size === 0) {
      setFeedbackMsg('Selected CSV file is empty (0 bytes).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFeedbackMsg('CSV file exceeds maximum size of 2 MB.');
      return;
    }
    const fp = `${file.name}|${file.size}|${file.lastModified}`;
    if (importKeyRef.current?.fp !== fp) {
      importKeyRef.current = { fp, key: createIdempotencyKey() };
    }
    const res = await importManagerRenewalsCsv(file, importKeyRef.current.key);
    if (!res.success) {
      setFeedbackMsg(safeTransferError(res, 'Bulk CSV renewal import failed.'));
      return;
    }
    importKeyRef.current = null;
    await refetch();
    setFeedbackMsg(`CSV import complete: ${res.data.renewedCount} renewed, ${res.data.skippedCount} skipped out of ${res.data.processedCount} rows.`);
  }, [refetch, setFeedbackMsg]);

  return { handleExportCsv, handleFileChange };
}
