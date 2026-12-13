'use client';
// DATA FLOW: AdminFinanceAutoSuspendPage -> useAdminFinanceAutoSuspendData -> admin_finance_auto_suspend.api -> backend.

import {
  executeAdminAutoSuspend,
  fetchAdminAutoSuspendRulesEnvelope,
  fetchAdminSuspendedMembers,
  restoreAdminSuspendedMember,
  upsertAdminAutoSuspendRules,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/api/admin_finance_auto_suspend.api';
import type {
  AdminFinanceAutoSuspendConfig,
  AdminFinanceAutoSuspendSuspendedStudent,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';
import {
  ADMIN_FINANCE_DEFAULT_AUTO_SUSPEND_CONFIG,
  hasFailureEnvelope,
  mapSuspendedMemberRow,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/adminFinanceAutoSuspendMapper';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useAdminFinanceAutoSuspendData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  fallbackBranchId: string | undefined
) {
  const [config, setConfig] = useState<AdminFinanceAutoSuspendConfig>(() => ({
    ...ADMIN_FINANCE_DEFAULT_AUTO_SUSPEND_CONFIG,
  }));
  const [suspended, setSuspended] = useState<AdminFinanceAutoSuspendSuspendedStudent[]>([]);
  const [memberUuidMap, setMemberUuidMap] = useState<Record<number, string>>({});
  const [remindedStudents, setRemindedStudents] = useState<Record<number, string>>({});

  // Effect contract: fetch live rules and suspended members on branch change; cleanup prevents stale updates.
  useEffect(() => {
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
          .map((raw, idx) => mapSuspendedMemberRow(raw as Record<string, unknown>, idx, selectedBranchName, uuidMap));
        setMemberUuidMap(uuidMap);
        setSuspended(suspendedRows);
        setConfig((prev) => ({ ...prev, currentlySuspended: suspendedRows.length }));
      })
      .catch((err) => {
        if (active) toast.error(err instanceof Error ? err.message : 'Failed to load suspended members.', { id: 'admin-auto-suspend-members-load-error' });
      });

    return () => { active = false; };
  }, [selectedBranchName, selectedBranchId]);

  const handleRestoreStudent = (student: AdminFinanceAutoSuspendSuspendedStudent) => {
    const memberUuid = memberUuidMap[student.id];
    if (!memberUuid) { toast.error('Unable to resolve member ID for restore.', { id: 'admin-auto-suspend-restore-error' }); return; }
    void restoreAdminSuspendedMember(memberUuid)
      .then((res) => {
        if (!res.success) { toast.error(res.message || 'Failed to restore student access.', { id: 'admin-auto-suspend-restore-error' }); return; }
        setSuspended((prev) => prev.filter((item) => item.id !== student.id));
        setConfig((prev) => ({ ...prev, currentlySuspended: Math.max(0, prev.currentlySuspended - 1), manualRestores: prev.manualRestores + 1 }));
        toast.success(`Student ${student.studentName} (${student.smartId}) seat access has been restored and dues cleared!`, { id: 'admin-auto-suspend-restore' });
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
