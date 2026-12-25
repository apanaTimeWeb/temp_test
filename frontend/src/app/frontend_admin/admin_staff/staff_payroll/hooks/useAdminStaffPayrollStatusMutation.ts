'use client';
// DATA FLOW: useAdminStaffPayrollData -> this hook -> updateAdminStaffPayrollStatus -> backend PATCH /status; invalidates payroll queries on commit.

import { updateAdminStaffPayrollStatus } from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.api';
import { ADMIN_STAFF_PAYROLL_QUERY_KEYS } from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.query_keys';
import type { StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import { toPayrollApiError } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/resolveAdminStaffPayrollErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from '@/lib/toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';

export function useAdminStaffPayrollStatusMutation(
  fmtErr: (err: unknown, key: string) => string,
  disabled: boolean,
) {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const queryClient = useQueryClient();
  const statusKeyRef = useRef<{ sig: string; key: string } | null>(null);

  const mutation = useMutation({
    mutationFn: async (vars: { record: StaffSalaryRecord; nextStatus: 'ON_HOLD' | 'PENDING' }) => {
      const sig = `${vars.record.id}:${vars.nextStatus}`;
      const key =
        statusKeyRef.current?.sig === sig
          ? statusKeyRef.current.key
          : (statusKeyRef.current = { sig, key: createIdempotencyKey() }).key;
      const res = await updateAdminStaffPayrollStatus(vars.record.id, { status: vars.nextStatus }, key);
      if (!res.success) throw toPayrollApiError(res, t('TOAST_STATUS_ERROR'));
      return vars;
    },
    onSuccess: async ({ record, nextStatus }) => {
      statusKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_PAYROLL_QUERY_KEYS.all });
      const msgKey = nextStatus === 'ON_HOLD' ? 'TOAST_HOLD_SUCCESS' : 'TOAST_RELEASE_SUCCESS';
      toast.success(t(msgKey, { name: record.staffName }), { id: `admin-staff-payroll-status-${record.id}` });
    },
    onError: (err: Error) => {
      toast.error(fmtErr(err, 'TOAST_STATUS_ERROR'), { id: 'admin-staff-payroll-status-error' });
    },
  });

  const toggleHoldStatus = useCallback(
    async (record: StaffSalaryRecord) => {
      if (disabled || mutation.isPending || record.status === 'DISBURSED') return false;
      const nextStatus: 'ON_HOLD' | 'PENDING' = record.status === 'ON_HOLD' ? 'PENDING' : 'ON_HOLD';
      try {
        await mutation.mutateAsync({ record, nextStatus });
        return true;
      } catch {
        return false;
      }
    },
    [disabled, mutation],
  );

  return { isUpdatingStatus: mutation.isPending, toggleHoldStatus };
}
