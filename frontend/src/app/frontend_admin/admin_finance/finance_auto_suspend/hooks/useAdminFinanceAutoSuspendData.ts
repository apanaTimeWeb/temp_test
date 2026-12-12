'use client';

import {
  executeAdminAutoSuspend,
  fetchAdminAutoSuspendRulesEnvelope,
  fetchAdminSuspendedMembers,
  restoreAdminSuspendedMember,
  upsertAdminAutoSuspendRules,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/api/admin_finance_auto_suspend.api';
import {
  ADMIN_FINANCE_DEFAULT_AUTO_SUSPEND_CONFIG,
  ADMIN_FINANCE_DEMO_SUSPENDED_STUDENTS,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/config/admin_finance_auto_suspend.demo_data';
import type {
  AdminFinanceAutoSuspendConfig,
  AdminFinanceAutoSuspendSuspendedStudent,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const VALID_SHIFTS = new Set(['Morning', 'Afternoon', 'Evening', 'Night', 'Full Day']);

function hasFailureEnvelope(res: unknown): string | null {
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    const msg = (res as { message?: unknown }).message;
    return typeof msg === 'string' && msg ? msg : 'Request failed';
  }
  return null;
}

function mapSuspendedRow(
  r: Record<string, unknown>,
  idx: number,
  selectedBranchName: string | undefined,
  uuidMap: Record<number, string>
): AdminFinanceAutoSuspendSuspendedStudent {
  const numericId = typeof r.id === 'number' ? r.id : idx + 1;
  if (r.id !== undefined) uuidMap[numericId] = String(r.id);
  const shiftStr = String(r.shiftName ?? r.shift ?? 'Morning');
  return {
    id: numericId,
    studentId: numericId,
    studentName: String(r.fullName ?? r.name ?? 'Member'),
    smartId: String(r.smartId ?? r.memberCode ?? r.id ?? '—'),
    phone: String(r.phone ?? ''),
    seat: r.seatNumber ? String(r.seatNumber) : '—',
    shift: VALID_SHIFTS.has(shiftStr) ? (shiftStr as AdminFinanceAutoSuspendSuspendedStudent['shift']) : 'Morning',
    branch: String(r.branchName ?? selectedBranchName ?? 'Main Branch'),
    duesAmount: Number(r.duesAmount ?? r.dueAmount ?? 0),
    daysOverdue: Number(r.daysOverdue ?? r.overdueDays ?? 0),
    suspendedSince: String(r.updatedAt ?? r.createdAt ?? '').slice(0, 10) || '—',
    planName: String(r.planName ?? 'Standard'),
  };
}

export function useAdminFinanceAutoSuspendData(
  isDemoMode: boolean,
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  fallbackBranchId: string | undefined
) {
  const [config, setConfig] = useState<AdminFinanceAutoSuspendConfig>(() =>
    isDemoMode
      ? { ...ADMIN_FINANCE_DEFAULT_AUTO_SUSPEND_CONFIG }
      : { ...ADMIN_FINANCE_DEFAULT_AUTO_SUSPEND_CONFIG, currentlySuspended: 0, manualRestores: 0 }
  );
  const [suspended, setSuspended] = useState<AdminFinanceAutoSuspendSuspendedStudent[]>(() =>
    isDemoMode ? [...ADMIN_FINANCE_DEMO_SUSPENDED_STUDENTS] : []
  );
  const [memberUuidMap, setMemberUuidMap] = useState<Record<number, string>>({});
  const [remindedStudents, setRemindedStudents] = useState<Record<number, string>>({});

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;

    void fetchAdminAutoSuspendRulesEnvelope(selectedBranchId)
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data) {
          toast.error(res.message || 'Failed to load auto-suspend rules.', { id: 'admin-auto-suspend-rules-load-error' });
          return;
        }
        const firstRule = Array.isArray(res.data) ? (res.data[0] as Record<string, unknown> | undefined) : (res.data as Record<string, unknown>);
        if (!firstRule || typeof firstRule !== 'object') return;
        const graceDays = firstRule.overdueGraceDays ?? firstRule.graceDays ?? firstRule.daysBeforeSuspend;
        if (typeof graceDays === 'number') setConfig((prev) => ({ ...prev, daysBeforeSuspend: graceDays }));
      })
      .catch((err) => {
        if (active) toast.error(err instanceof Error ? err.message : 'Failed to load auto-suspend rules.', { id: 'admin-auto-suspend-rules-load-error' });
      });

    void fetchAdminSuspendedMembers(selectedBranchId)
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data) {
          toast.error(res.message || 'Failed to load suspended members.', { id: 'admin-auto-suspend-members-load-error' });
          return;
        }
        const rows = Array.isArray(res.data) ? res.data : typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items) ? ((res.data as { items: unknown[] }).items) : [];
        const uuidMap: Record<number, string> = {};
        const suspendedRows = rows
          .filter((raw) => String((raw as Record<string, unknown>).status ?? '').toUpperCase() === 'SUSPENDED')
          .map((raw, idx) => mapSuspendedRow(raw as Record<string, unknown>, idx, selectedBranchName, uuidMap));
        setMemberUuidMap(uuidMap);
        setSuspended(suspendedRows);
        setConfig((prev) => ({ ...prev, currentlySuspended: suspendedRows.length }));
      })
      .catch((err) => {
        if (active) toast.error(err instanceof Error ? err.message : 'Failed to load suspended members.', { id: 'admin-auto-suspend-members-load-error' });
      });

    return () => { active = false; };
  }, [isDemoMode, selectedBranchName, selectedBranchId]);

  const handleRestoreStudent = (student: AdminFinanceAutoSuspendSuspendedStudent) => {
    const applyRestore = () => {
      setSuspended((prev) => prev.filter((item) => item.id !== student.id));
      setConfig((prev) => ({ ...prev, currentlySuspended: Math.max(0, prev.currentlySuspended - 1), manualRestores: prev.manualRestores + 1 }));
      toast.success(`Student ${student.studentName} (${student.smartId}) seat access has been restored and dues cleared!`, { id: 'admin-auto-suspend-restore' });
    };
    if (isDemoMode) { applyRestore(); return; }
    const memberUuid = memberUuidMap[student.id];
    if (!memberUuid) { toast.error('Unable to resolve member ID for restore.', { id: 'admin-auto-suspend-restore-error' }); return; }
    void restoreAdminSuspendedMember(memberUuid)
      .then((res) => {
        if (!res.success) { toast.error(res.message || 'Failed to restore student access.', { id: 'admin-auto-suspend-restore-error' }); return; }
        applyRestore();
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to restore student access.', { id: 'admin-auto-suspend-restore-error' }));
  };

  const handleToggleGraceDays = () => {
    const nextDays = config.daysBeforeSuspend === 7 ? 3 : 7;
    const targetBranchId = selectedBranchId !== 'all' ? selectedBranchId : fallbackBranchId;
    void upsertAdminAutoSuspendRules({ ...(targetBranchId ? { branchId: targetBranchId } : {}), overdueGraceDays: nextDays, enabled: true })
      .then((res) => {
        const failure = hasFailureEnvelope(res);
        if (failure) { toast.error(failure, { id: 'admin-auto-suspend-rule-error' }); return; }
        setConfig((prev) => ({ ...prev, daysBeforeSuspend: nextDays }));
        toast.success(`Grace period updated to ${nextDays} days.`, { id: 'admin-auto-suspend-rule-save' });
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to update rule', { id: 'admin-auto-suspend-rule-error' }));
  };

  const handleRunAutoSuspend = () => {
    const targetBranchId = selectedBranchId !== 'all' ? selectedBranchId : fallbackBranchId;
    if (!targetBranchId) { toast.error('Select a branch to run auto-suspend.', { id: 'admin-auto-suspend-run-error' }); return; }
    void executeAdminAutoSuspend(targetBranchId)
      .then((res) => {
        const failure = hasFailureEnvelope(res);
        if (failure) { toast.error(failure, { id: 'admin-auto-suspend-run-error' }); return; }
        toast.success('Auto-suspend check executed for branch.', { id: 'admin-auto-suspend-run-success' });
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to execute auto-suspend', { id: 'admin-auto-suspend-run-error' }));
  };

  const handleWhatsAppSentSuccess = (studentId: number) => {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setRemindedStudents((prev) => ({ ...prev, [studentId]: timeStr }));
  };

  return { config, suspended, remindedStudents, handleRestoreStudent, handleToggleGraceDays, handleRunAutoSuspend, handleWhatsAppSentSuccess };
}
