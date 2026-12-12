'use client';
// DATA FLOW: staff_payroll hook -> this data hook -> staff_payroll.api -> backend; normalizes live records and reconciles financial disbursals authoritatively.

import { disburseAdminStaffPayroll, fetchAdminStaffPayroll } from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.api';
import { ADMIN_STAFF_PAYROLL_DEMO_DATA } from '@/app/frontend_admin/admin_staff/staff_payroll/config/admin_staff_payroll.demo_data';
import type { DisburseSalaryInput, StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import { normalizePayrollRecords } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/adminStaffPayrollNormalizer';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useAdminStaffPayrollData(effectiveBranchId: string, isDemoMode: boolean) {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const [records, setRecords] = useState<StaffSalaryRecord[]>(() => (isDemoMode ? ADMIN_STAFF_PAYROLL_DEMO_DATA : []));

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminStaffPayroll()
      .then((res) => {
        if (!active) return;
        if (!res.success || !Array.isArray(res.data)) {
          toast.error(res.message || 'Failed to load staff payroll.', { id: 'admin-staff-payroll-fetch-error' });
          return;
        }
        setRecords(normalizePayrollRecords(res.data));
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Failed to load staff payroll.', { id: 'admin-staff-payroll-fetch-error' });
      });
    return () => { active = false; };
  }, [effectiveBranchId, isDemoMode]);

  const disburseSingle = useCallback(async (input: DisburseSalaryInput) => {
    const target = records.find((r) => r.id === input.payrollId);
    const applyLocal = () => setRecords((prev) => prev.map((r) => (
      r.id === input.payrollId ? { ...r, status: 'DISBURSED', disbursedAt: new Date().toISOString(), paymentMethod: input.paymentMethod, transactionRef: input.transactionRef } : r
    )));
    const notifySuccess = () => toast.success(t('TOAST_DISBURSE_SUCCESS', { name: target?.staffName ?? 'Staff Member', amount: target?.netPayable.toLocaleString('en-IN') ?? '0' }), { id: 'admin-staff-payroll-disburse' });
    if (isDemoMode) {
      applyLocal();
      notifySuccess();
      return true;
    }
    try {
      const res = await disburseAdminStaffPayroll(input);
      if (!res.success) {
        toast.error(res.message || 'Failed to disburse salary', { id: 'admin-staff-payroll-disburse-error' });
        return false;
      }
      applyLocal();
      notifySuccess();
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to disburse salary', { id: 'admin-staff-payroll-disburse-error' });
      return false;
    }
  }, [isDemoMode, records, t]);

  const disburseBulk = useCallback(async (selectedMonth: string) => {
    const pendingList = records.filter((r) => r.status !== 'DISBURSED' && (!selectedMonth || r.month === selectedMonth));
    if (pendingList.length === 0) {
      toast.info('All payroll records for this month are already disbursed', { id: 'admin-staff-payroll-bulk-none' });
      return;
    }
    const totalDisbursedSum = pendingList.reduce((acc, r) => acc + r.netPayable, 0);
    const timestamp = new Date().toISOString();
    const bulkRef = `BULK-NEFT-${Date.now().toString().slice(-8)}`;
    const markBulkLocal = (ids?: Set<string>) => setRecords((prev) => prev.map((r) => (
      (!ids || ids.has(r.id)) && r.status !== 'DISBURSED' && (!selectedMonth || r.month === selectedMonth)
        ? { ...r, status: 'DISBURSED' as const, disbursedAt: timestamp, paymentMethod: 'BANK_TRANSFER' as const, transactionRef: bulkRef }
        : r
    )));
    if (isDemoMode) {
      markBulkLocal();
      toast.success(`Bulk disbursed ₹${totalDisbursedSum.toLocaleString('en-IN')} to ${pendingList.length} staff members`, { id: 'admin-staff-payroll-bulk-success' });
      return;
    }
    const results = await Promise.allSettled(
      pendingList.map(async (r) => ({ id: r.id, res: await disburseAdminStaffPayroll({ payrollId: r.id, paymentMethod: 'BANK_TRANSFER', transactionRef: bulkRef }) })),
    );
    const succeededIds = new Set(
      results.flatMap((r) => (r.status === 'fulfilled' && r.value.res.success ? [r.value.id] : [])),
    );
    if (succeededIds.size > 0) {
      markBulkLocal(succeededIds);
      toast.success(`Bulk disbursed ₹${totalDisbursedSum.toLocaleString('en-IN')} to ${succeededIds.size} staff members`, { id: 'admin-staff-payroll-bulk-success' });
    } else {
      toast.error('Failed to bulk disburse payroll.', { id: 'admin-staff-payroll-bulk-error' });
    }
  }, [isDemoMode, records]);

  return { records, disburseSingle, disburseBulk };
}
