'use client';
// DATA FLOW: staff_payroll hook -> this data hook -> staff_payroll.api -> backend; normalizes live records and reconciles financial disbursals authoritatively via TanStack Query.

import { disburseAdminStaffPayroll, fetchAdminStaffPayroll } from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.api';
import { ADMIN_STAFF_PAYROLL_QUERY_KEYS } from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.query_keys';
import type { DisburseSalaryInput, StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import { normalizePayrollRecords } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/adminStaffPayrollNormalizer';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';

export function useAdminStaffPayrollData(effectiveBranchId: string) {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const queryClient = useQueryClient();
  const singleKeyRef = useRef<string | null>(null);
  const bulkKeyMapRef = useRef<Map<string, string>>(new Map());

  const payrollQuery = useQuery<StaffSalaryRecord[], Error>({
    queryKey: ADMIN_STAFF_PAYROLL_QUERY_KEYS.list({ branchId: effectiveBranchId }),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await fetchAdminStaffPayroll(effectiveBranchId);
      if (!res.success || !Array.isArray(res.data)) {
        throw new Error(res.message || 'Failed to load staff payroll.');
      }
      return normalizePayrollRecords(res.data);
    },
  });

  useEffect(() => {
    if (payrollQuery.isError && payrollQuery.error) {
      toast.error(payrollQuery.error.message || 'Failed to load staff payroll.', {
        id: 'admin-staff-payroll-fetch-error',
      });
    }
  }, [payrollQuery.isError, payrollQuery.error]);

  const records = payrollQuery.data ?? [];

  const disburseSingleMutation = useMutation({
    mutationFn: async (input: DisburseSalaryInput) => {
      const key = singleKeyRef.current ?? createIdempotencyKey();
      singleKeyRef.current = key;
      const res = await disburseAdminStaffPayroll(input, key);
      if (!res.success) {
        throw new Error(res.message || 'Failed to disburse salary');
      }
      return res;
    },
    onSuccess: async (_data, input) => {
      singleKeyRef.current = null;
      const target = records.find((r) => r.id === input.payrollId);
      await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_PAYROLL_QUERY_KEYS.all });
      toast.success(
        t('TOAST_DISBURSE_SUCCESS', {
          name: target?.staffName ?? 'Staff Member',
          amount: target?.netPayable.toLocaleString('en-IN') ?? '0',
        }),
        { id: 'admin-staff-payroll-disburse' },
      );
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to disburse salary', {
        id: 'admin-staff-payroll-disburse-error',
      });
    },
  });

  const disburseBulkMutation = useMutation({
    mutationFn: async (selectedMonth: string) => {
      const pendingList = records.filter(
        (r) => r.status !== 'DISBURSED' && (!selectedMonth || r.month === selectedMonth),
      );
      if (pendingList.length === 0) {
        return { empty: true, succeededIds: [] as string[], totalDisbursedSum: 0 };
      }
      const totalDisbursedSum = pendingList.reduce((acc, r) => acc + r.netPayable, 0);
      const bulkRef = `BULK-NEFT-${Date.now().toString().slice(-8)}`;
      const results = await Promise.allSettled(
        pendingList.map(async (r) => {
          const existingKey = bulkKeyMapRef.current.get(r.id) ?? createIdempotencyKey();
          bulkKeyMapRef.current.set(r.id, existingKey);
          const res = await disburseAdminStaffPayroll(
            { payrollId: r.id, paymentMethod: 'BANK_TRANSFER', transactionRef: bulkRef },
            existingKey,
          );
          if (res.success) {
            bulkKeyMapRef.current.delete(r.id);
          }
          return { id: r.id, ok: res.success };
        }),
      );
      const succeededIds = results.flatMap((r) =>
        r.status === 'fulfilled' && r.value.ok ? [r.value.id] : [],
      );
      if (succeededIds.length === 0) {
        throw new Error('Failed to bulk disburse payroll.');
      }
      return { empty: false, succeededIds, totalDisbursedSum };
    },
    onSuccess: async (result) => {
      if (result.empty) {
        toast.info('All payroll records for this month are already disbursed', {
          id: 'admin-staff-payroll-bulk-none',
        });
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_PAYROLL_QUERY_KEYS.all });
      toast.success(
        `Bulk disbursed ₹${result.totalDisbursedSum.toLocaleString('en-IN')} to ${result.succeededIds.length} staff members`,
        { id: 'admin-staff-payroll-bulk-success' },
      );
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to bulk disburse payroll.', {
        id: 'admin-staff-payroll-bulk-error',
      });
    },
  });

  const disburseSingle = useCallback(
    async (input: DisburseSalaryInput) => {
      try {
        await disburseSingleMutation.mutateAsync(input);
        return true;
      } catch {
        return false;
      }
    },
    [disburseSingleMutation],
  );

  const disburseBulk = useCallback(
    async (selectedMonth: string) => {
      try {
        await disburseBulkMutation.mutateAsync(selectedMonth);
      } catch {
        // Error toast handled in onError
      }
    },
    [disburseBulkMutation],
  );

  const refetch = useCallback(() => {
    void payrollQuery.refetch();
  }, [payrollQuery]);

  return {
    records,
    isLoading: payrollQuery.isLoading,
    isFetching: payrollQuery.isFetching,
    isError: payrollQuery.isError,
    errorMessage: payrollQuery.error?.message ?? null,
    refetch,
    isDisbursing: disburseSingleMutation.isPending || disburseBulkMutation.isPending,
    disburseSingle,
    disburseBulk,
  };
}
