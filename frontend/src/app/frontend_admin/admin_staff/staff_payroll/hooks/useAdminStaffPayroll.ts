'use client';

import { ADMIN_STAFF_PAYROLL_DEMO_DATA } from '@/app/frontend_admin/admin_staff/staff_payroll/config/admin_staff_payroll.demo_data';
import type {
  DisburseSalaryInput,
  StaffSalaryRecord,
} from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import type {
  AdminStaffPayrollModel,
  StaffPayrollFilterState,
  StaffPayrollKpiSummary,
} from '@/app/frontend_admin/admin_staff/staff_payroll/types/AdminStaffPayrollTypes';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { ADMIN_STAFF_PAYROLL_API } from '@/app/frontend_admin/admin_staff/staff_payroll/config/admin_staff_payroll.url_config';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

export function useAdminStaffPayroll(): AdminStaffPayrollModel {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const { selectedBranchId: globalBranchId } = useAdminBranch();
  const isDemoMode = isFrontendDemoModeEnabled();

  const [selectedBranchId, setSelectedBranchId] = useState<string>(globalBranchId || 'all');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (globalBranchId) setSelectedBranchId(globalBranchId);
  }, [globalBranchId]);

  const [records, setRecords] = useState<StaffSalaryRecord[]>(() =>
    isDemoMode ? ADMIN_STAFF_PAYROLL_DEMO_DATA : []
  );
  const [selectedRecordForSlip, setSelectedRecordForSlip] = useState<StaffSalaryRecord | null>(null);
  const [selectedRecordForDisbursal, setSelectedRecordForDisbursal] = useState<StaffSalaryRecord | null>(null);

  const effectiveBranchId = selectedBranchId === 'all' && globalBranchId !== 'all' ? globalBranchId : selectedBranchId;

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void apiFetch<Array<StaffSalaryRecord & Record<string, unknown>>>(ADMIN_STAFF_PAYROLL_API.LIST, { method: 'GET' }).then((res) => {
      if (active && res.success && Array.isArray(res.data)) {
        const toInt = (val: unknown): number => {
          const n = typeof val === 'number' ? val : typeof val === 'string' ? Number(val) : 0;
          return Number.isFinite(n) ? Math.trunc(n) : 0;
        };
        const normalized: StaffSalaryRecord[] = res.data.map((raw) => {
          const r = raw as unknown as Record<string, unknown>;
          const bank = (r.bankDetails && typeof r.bankDetails === 'object' ? r.bankDetails : {}) as Record<string, unknown>;
          const stats = (r.attendanceStats && typeof r.attendanceStats === 'object' ? r.attendanceStats : {}) as Record<string, unknown>;
          return {
            id: String(r.id ?? ''),
            staffId: String(r.staffId ?? ''),
            staffName: String(r.staffName ?? 'Staff Member'),
            role: String(r.role ?? 'STAFF'),
            branchId: String(r.branchId ?? ''),
            branchName: String(r.branchName ?? 'Main Branch'),
            month: String(r.month ?? r.payrollMonth ?? ''),
            baseSalary: r.baseSalary !== undefined ? toInt(r.baseSalary) : toInt(r.baseSalaryMinor),
            allowances: r.allowances !== undefined ? toInt(r.allowances) : toInt(r.allowancesMinor),
            deductions: r.deductions !== undefined ? toInt(r.deductions) : toInt(r.deductionsMinor),
            advanceSalaryDeduction:
              r.advanceSalaryDeduction !== undefined ? toInt(r.advanceSalaryDeduction) : toInt(r.advanceDeductionMinor),
            netPayable: r.netPayable !== undefined ? toInt(r.netPayable) : toInt(r.netPayableMinor),
            status: (r.status as StaffSalaryRecord['status']) ?? 'PENDING',
            disbursedAt: (r.disbursedAt ?? null) as string | null,
            paymentMethod: (r.paymentMethod ?? null) as StaffSalaryRecord['paymentMethod'],
            transactionRef: (r.transactionRef ?? null) as string | null,
            bankDetails: {
              accountNoMasked: String(bank.accountNoMasked ?? 'XXXX'),
              ifsc: String(bank.ifsc ?? ''),
              bankName: String(bank.bankName ?? ''),
            },
            attendanceStats: {
              totalWorkingDays: toInt(stats.totalWorkingDays ?? 30),
              presentDays: toInt(stats.presentDays ?? 0),
              absentDays: toInt(stats.absentDays ?? 0),
              leavesTaken: toInt(stats.leavesTaken ?? 0),
            },
          };
        });
        setRecords(normalized);
      }
    }).catch((err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to disburse salary');
    });
    return () => { active = false; };
  }, [effectiveBranchId, isDemoMode]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (effectiveBranchId !== 'all' && r.branchId !== effectiveBranchId) return false;
      if (selectedMonth && r.month !== selectedMonth) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        if (!r.staffName.toLowerCase().includes(q) && !r.staffId.toLowerCase().includes(q) && !r.role.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [records, effectiveBranchId, selectedMonth, statusFilter, searchQuery]);

  const kpis: StaffPayrollKpiSummary = useMemo(() => {
    let totalPayrollAmount = 0;
    let disbursedAmount = 0;
    let pendingAmount = 0;
    let disbursedStaffCount = 0;
    let pendingStaffCount = 0;
    let totalDeductions = 0;

    for (const r of filteredRecords) {
      totalPayrollAmount += r.netPayable;
      totalDeductions += r.deductions;
      if (r.status === 'DISBURSED') {
        disbursedAmount += r.netPayable;
        disbursedStaffCount += 1;
      } else {
        pendingAmount += r.netPayable;
        pendingStaffCount += 1;
      }
    }

    return {
      totalPayrollAmount, disbursedAmount, pendingAmount,
      totalStaffCount: filteredRecords.length, disbursedStaffCount, pendingStaffCount, totalDeductions,
    };
  }, [filteredRecords]);

  const handleDisburseConfirm = useCallback((input: DisburseSalaryInput) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === input.payrollId
          ? { ...r, status: 'DISBURSED', disbursedAt: new Date().toISOString(), paymentMethod: input.paymentMethod, transactionRef: input.transactionRef }
          : r
      )
    );
    const idempotencyKey = createIdempotencyKey();
    void apiFetch(ADMIN_STAFF_PAYROLL_API.DISBURSE, {
      method: 'POST',
      idempotencyKey,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(input),
    }).catch((err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to disburse salary');
    });
    const target = records.find((r) => r.id === input.payrollId);
    toast.success(t('TOAST_DISBURSE_SUCCESS', { name: target?.staffName ?? 'Staff Member', amount: target?.netPayable.toLocaleString('en-IN') ?? '0' }), { id: 'admin-staff-payroll-disburse' });
    setSelectedRecordForDisbursal(null);
  }, [records, t]);

  const handleBulkDisburse = useCallback(() => {
    const pendingList = records.filter((r) => r.status !== 'DISBURSED' && (!selectedMonth || r.month === selectedMonth));
    if (pendingList.length === 0) {
      toast.info('All payroll records for this month are already disbursed', { id: 'admin-staff-payroll-bulk-none' });
      return;
    }
    const totalDisbursedSum = pendingList.reduce((acc, r) => acc + r.netPayable, 0);
    const timestamp = new Date().toISOString();
    const bulkRef = `BULK-NEFT-${Date.now().toString().slice(-8)}`;
    if (!isDemoMode) {
      void Promise.allSettled(
        pendingList.map((r) => {
          const idempotencyKey = createIdempotencyKey();
          return apiFetch(ADMIN_STAFF_PAYROLL_API.DISBURSE, {
            method: 'POST',
            idempotencyKey,
            headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
            body: JSON.stringify({
              payrollId: r.id,
              paymentMethod: 'BANK_TRANSFER',
              transactionRef: bulkRef,
            }),
          });
        }),
      ).then((results) => {
        const succeeded = results.filter((res) => res.status === 'fulfilled').length;
        if (succeeded > 0) {
          setRecords((prev) =>
            prev.map((r) =>
              r.status !== 'DISBURSED' && (!selectedMonth || r.month === selectedMonth)
                ? { ...r, status: 'DISBURSED' as const, disbursedAt: timestamp, paymentMethod: 'BANK_TRANSFER' as const, transactionRef: bulkRef }
                : r
            )
          );
          toast.success(`Bulk disbursed ₹${totalDisbursedSum.toLocaleString('en-IN')} to ${succeeded} staff members`, { id: 'admin-staff-payroll-bulk-success' });
        } else {
          toast.error('Failed to bulk disburse payroll.', { id: 'admin-staff-payroll-bulk-error' });
        }
      });
      return;
    }
    setRecords((prev) =>
      prev.map((r) =>
        r.status !== 'DISBURSED' && (!selectedMonth || r.month === selectedMonth)
          ? { ...r, status: 'DISBURSED' as const, disbursedAt: timestamp, paymentMethod: 'BANK_TRANSFER' as const, transactionRef: bulkRef }
          : r
      )
    );
    toast.success(`Bulk disbursed ₹${totalDisbursedSum.toLocaleString('en-IN')} to ${pendingList.length} staff members`, { id: 'admin-staff-payroll-bulk-success' });
  }, [isDemoMode, records, selectedMonth]);

  const filters: StaffPayrollFilterState = { selectedBranchId: effectiveBranchId, selectedMonth, statusFilter, searchQuery };

  return {
    filters, setSelectedBranchId, setSelectedMonth, setStatusFilter, setSearchQuery, kpis,
    records: filteredRecords, isDemoMode,
    selectedRecordForSlip, setSelectedRecordForSlip,
    selectedRecordForDisbursal, setSelectedRecordForDisbursal,
    handleDisburseConfirm, handleBulkDisburse,
  };
}
export default useAdminStaffPayroll;
