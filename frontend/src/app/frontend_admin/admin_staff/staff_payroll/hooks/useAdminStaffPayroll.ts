'use client';
// DATA FLOW: staff_payroll route/container -> this hook -> useAdminStaffPayrollData -> owning module components; state and query updates return through explicit typed callbacks.

import { useAdminStaffPayrollData } from '@/app/frontend_admin/admin_staff/staff_payroll/hooks/useAdminStaffPayrollData';
import { toLocalCalendarIsoMonth } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/resolveAdminStaffPayrollErrorMessage';
import type {
  DisburseSalaryInput,
  StaffSalaryRecord,
} from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import type {
  AdminStaffPayrollModel,
  StaffPayrollFilterState,
  StaffPayrollKpiSummary,
} from '@/app/frontend_admin/admin_staff/staff_payroll/types/AdminStaffPayrollTypes';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { useCallback, useEffect, useMemo, useState } from 'react';

function readInitialParam(key: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  return new URLSearchParams(window.location.search).get(key) ?? fallback;
}

export function useAdminStaffPayroll(): AdminStaffPayrollModel {
  const { selectedBranchId: globalBranchId } = useAdminBranch();

  const [selectedBranchId, setSelectedBranchId] = useState<string>(globalBranchId || 'all');
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    readInitialParam('month', toLocalCalendarIsoMonth()),
  );
  const [statusFilter, setStatusFilter] = useState<string>(() => readInitialParam('status', 'all'));
  const [searchQuery, setSearchQuery] = useState<string>(() => readInitialParam('q', ''));
  const [selectedRecordForSlip, setSelectedRecordForSlip] = useState<StaffSalaryRecord | null>(null);
  const [selectedRecordForDisbursal, setSelectedRecordForDisbursal] = useState<StaffSalaryRecord | null>(null);

  useEffect(() => {
    if (globalBranchId) setSelectedBranchId(globalBranchId);
  }, [globalBranchId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (selectedMonth) params.set('month', selectedMonth);
    else params.delete('month');
    if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
    else params.delete('status');
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    else params.delete('q');
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  }, [selectedMonth, statusFilter, searchQuery]);

  const effectiveBranchId = selectedBranchId === 'all' && globalBranchId !== 'all' ? globalBranchId : selectedBranchId;
  const {
    records,
    isLoading,
    isFetching,
    isError,
    errorMessage,
    refetch,
    isDisbursing,
    disburseSingle,
    disburseBulk,
  } = useAdminStaffPayrollData(effectiveBranchId);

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
    void disburseSingle(input).then((ok) => {
      if (ok) setSelectedRecordForDisbursal(null);
    });
  }, [disburseSingle]);

  const handleBulkDisburse = useCallback(() => {
    void disburseBulk(selectedMonth);
  }, [disburseBulk, selectedMonth]);

  const availableMonths = useMemo(
    () => Array.from(new Set(records.map((r) => r.month).filter(Boolean))).sort((a, b) => b.localeCompare(a)),
    [records],
  );

  const filters: StaffPayrollFilterState = { selectedBranchId: effectiveBranchId, selectedMonth, statusFilter, searchQuery };

  return {
    filters, setSelectedBranchId, setSelectedMonth, setStatusFilter, setSearchQuery, kpis,
    records: filteredRecords,
    availableMonths,
    isLoading,
    isFetching,
    isError,
    errorMessage,
    refetch,
    isDisbursing,
    selectedRecordForSlip, setSelectedRecordForSlip,
    selectedRecordForDisbursal, setSelectedRecordForDisbursal,
    handleDisburseConfirm, handleBulkDisburse,
  };
}
export default useAdminStaffPayroll;
