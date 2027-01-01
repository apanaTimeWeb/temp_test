'use client';
// DATA FLOW: staff_payroll hook -> this data hook -> staff_payroll.api -> backend; normalizes live records and reconciles financial disbursals authoritatively via TanStack Query.

import { disburseAdminStaffPayroll, fetchAdminStaffPayroll } from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.api';
import {
  ADMIN_STAFF_PAYROLL_QUERY_KEYS,
  buildStaffPayrollScopeKey,
} from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.query_keys';
import { useAdminStaffPayrollStatusMutation } from '@/app/frontend_admin/admin_staff/staff_payroll/hooks/useAdminStaffPayrollStatusMutation';
import type { DisburseSalaryInput, StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import { normalizePayrollRecords } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/adminStaffPayrollNormalizer';
import { formatAdminStaffPayrollCurrency } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/formatAdminStaffPayrollCurrency';
import { resolveAdminStaffPayrollErrorMessage, toPayrollApiError } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/resolveAdminStaffPayrollErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

export function useAdminStaffPayrollData(effectiveBranchId: string) {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const queryClient = useQueryClient();
  const singleKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const bulkKeyMapRef = useRef<Map<string, string>>(new Map());
  const currentUser = getCurrentUser?.('admin') ?? null;
  const currentUserTenantId = typeof currentUser?.tenantId === 'string' ? currentUser.tenantId : null;
  const currentUserId = typeof currentUser?.id === 'string' ? currentUser.id : typeof currentUser?.userId === 'string' ? currentUser.userId : null;
  const scope = useMemo(
    () => ({ role: currentUser?.role ?? 'admin', libraryId: currentUserTenantId, branchId: effectiveBranchId, userId: currentUserId }),
    [currentUser?.role, currentUserTenantId, currentUserId, effectiveBranchId],
  );
  const scopeKey = buildStaffPayrollScopeKey(scope);
  const prevScopeRef = useRef<string>(scopeKey);
  useEffect(() => { prevScopeRef.current = scopeKey; }, [scopeKey]);
  const fmtErr = useCallback(
    (err: unknown, key: string) =>
      resolveAdminStaffPayrollErrorMessage(err, { network: t('PAYROLL_ERROR_NETWORK'), timeout: t('PAYROLL_ERROR_TIMEOUT'), generic: t(key) }),
    [t],
  );

  const payrollQuery = useQuery<{ items: StaffSalaryRecord[]; activeStaffCount: number | null }, Error>({
    queryKey: ADMIN_STAFF_PAYROLL_QUERY_KEYS.list(scope),
    placeholderData: (prev) => (prevScopeRef.current === scopeKey ? prev : undefined),
    queryFn: async () => {
      const res = await fetchAdminStaffPayroll(effectiveBranchId);
      if (!res.success || !Array.isArray(res.data)) throw toPayrollApiError(res, t('TOAST_LOAD_ERROR'));
      const rawMeta = res.meta as { activeStaffCount?: unknown } | undefined;
      const activeStaffCount = typeof rawMeta?.activeStaffCount === 'number' && Number.isFinite(rawMeta.activeStaffCount) && rawMeta.activeStaffCount >= 0 ? Math.trunc(rawMeta.activeStaffCount) : null;
      return { items: normalizePayrollRecords(res.data), activeStaffCount };
    },
  });

  useEffect(() => {
    if (payrollQuery.isError && payrollQuery.error) {
      toast.error(fmtErr(payrollQuery.error, 'TOAST_LOAD_ERROR'), { id: 'admin-staff-payroll-fetch-error' });
    }
  }, [fmtErr, payrollQuery.isError, payrollQuery.error]);

  const records = payrollQuery.data?.items ?? [];
  const activeStaffCount = payrollQuery.data?.activeStaffCount ?? null;

  const disburseSingleMutation = useMutation({
    mutationFn: async (input: DisburseSalaryInput) => {
      const sig = JSON.stringify({ payrollId: input.payrollId, paymentMethod: input.paymentMethod, transactionRef: input.transactionRef ?? '', notes: input.notes ?? '' });
      const key =
        singleKeyRef.current && singleKeyRef.current.sig === sig
          ? singleKeyRef.current.key
          : (singleKeyRef.current = { sig, key: createIdempotencyKey() }).key;
      const res = await disburseAdminStaffPayroll(input, key);
      if (!res.success) throw toPayrollApiError(res, t('TOAST_DISBURSE_ERROR'));
      return res;
    },
    onSuccess: async (_data, input) => {
      singleKeyRef.current = null;
      const target = records.find((r) => r.id === input.payrollId);
      await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_PAYROLL_QUERY_KEYS.all });
      const formattedAmount = formatAdminStaffPayrollCurrency(target?.netPayable ?? 0, 2, undefined, target?.currency);
      toast.success(t('TOAST_DISBURSE_SUCCESS', { name: target?.staffName ?? 'Staff Member', amount: formattedAmount }), { id: 'admin-staff-payroll-disburse' });
    },
    onError: (err: Error) => {
      toast.error(fmtErr(err, 'TOAST_DISBURSE_ERROR'), { id: 'admin-staff-payroll-disburse-error' });
    },
  });

  const disburseBulkMutation = useMutation({
    mutationFn: async (selectedMonth: string) => {
      const pendingList = records.filter((r) => r.status === 'PENDING' && (!selectedMonth || r.month === selectedMonth));
      if (pendingList.length === 0) return { empty: true, succeededIds: [] as string[], failedCount: 0, totalDisbursedSum: 0, currency: 'INR' };
      const results = await Promise.allSettled(
        pendingList.map(async (r) => {
          const existingKey = bulkKeyMapRef.current.get(r.id) ?? createIdempotencyKey();
          bulkKeyMapRef.current.set(r.id, existingKey);
          // FIN-04: Never fabricate synthetic NEFT bank references; omit so user/backend supplies authoritative UTR.
          const res = await disburseAdminStaffPayroll({ payrollId: r.id, paymentMethod: 'BANK_TRANSFER' }, existingKey);
          if (res.success) bulkKeyMapRef.current.delete(r.id);
          return { id: r.id, ok: res.success, netPayable: r.netPayable, currency: r.currency ?? 'INR' };
        }),
      );
      const succeeded = results.flatMap((r) => (r.status === 'fulfilled' && r.value.ok ? [r.value] : []));
      const failedCount = pendingList.length - succeeded.length;
      if (succeeded.length === 0) throw new Error(t('TOAST_BULK_ERROR'));
      const totalsByCurr = new Map<string, number>();
      for (const s of succeeded) totalsByCurr.set(s.currency, (totalsByCurr.get(s.currency) ?? 0) + s.netPayable);
      const bulkCurrency = succeeded[0]?.currency ?? 'INR';
      const totalDisbursedSum = totalsByCurr.get(bulkCurrency) ?? 0;
      const formattedByCurrency = Array.from(totalsByCurr.entries()).map(([ccy, sum]) => formatAdminStaffPayrollCurrency(sum, 2, undefined, ccy)).join(' · ');
      return { empty: false, succeededIds: succeeded.map((s) => s.id), failedCount, totalDisbursedSum, currency: bulkCurrency, formattedByCurrency };
    },
    onSuccess: async (result) => {
      if (result.empty) { toast.info(t('TOAST_BULK_NONE'), { id: 'admin-staff-payroll-bulk-none' }); return; }
      await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_PAYROLL_QUERY_KEYS.all });
      const formattedTotal = result.formattedByCurrency || formatAdminStaffPayrollCurrency(result.totalDisbursedSum, 2, undefined, result.currency);
      if (result.failedCount > 0) {
        toast.warning(
          t('TOAST_BULK_PARTIAL', { amount: formattedTotal, count: result.succeededIds.length, failedCount: result.failedCount }),
          { id: 'admin-staff-payroll-bulk-partial' },
        );
        return;
      }
      toast.success(t('TOAST_BULK_SUCCESS', { amount: formattedTotal, count: result.succeededIds.length }), { id: 'admin-staff-payroll-bulk-success' });
    },
    onError: (err: Error) => {
      toast.error(fmtErr(err, 'TOAST_BULK_ERROR'), { id: 'admin-staff-payroll-bulk-error' });
    },
  });

  const isDisbursing = disburseSingleMutation.isPending || disburseBulkMutation.isPending;
  const { isUpdatingStatus, toggleHoldStatus } = useAdminStaffPayrollStatusMutation(fmtErr, isDisbursing);
  const disburseSingle = useCallback(async (input: DisburseSalaryInput) => {
    if (isDisbursing || isUpdatingStatus) return false;
    try { await disburseSingleMutation.mutateAsync(input); return true; } catch { return false; }
  }, [disburseSingleMutation, isDisbursing, isUpdatingStatus]);

  const disburseBulk = useCallback(async (selectedMonth: string) => {
    if (isDisbursing || isUpdatingStatus) return;
    try { await disburseBulkMutation.mutateAsync(selectedMonth); } catch { /* Error toast handled in onError */ }
  }, [disburseBulkMutation, isDisbursing, isUpdatingStatus]);

  const refetch = useCallback(() => { void payrollQuery.refetch(); }, [payrollQuery]);
  const errorMessage = payrollQuery.isError ? fmtErr(payrollQuery.error, 'TOAST_LOAD_ERROR') : null;

  return {
    records, activeStaffCount, isLoading: payrollQuery.isLoading, isFetching: payrollQuery.isFetching, isError: payrollQuery.isError,
    errorMessage, refetch, isDisbursing, isUpdatingStatus, disburseSingle, disburseBulk, toggleHoldStatus,
  };
}
