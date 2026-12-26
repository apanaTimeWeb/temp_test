'use client';
// DATA FLOW: AdminFinanceAutoSuspendPage -> useAdminFinanceAutoSuspendData -> admin_finance_auto_suspend.api -> backend.

import {
  fetchAdminAutoSuspendRules,
  fetchAdminSuspendedMembersPage,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/api/admin_finance_auto_suspend.api';
import {
  ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS,
  buildAutoSuspendScopeKey,
  type AdminFinanceAutoSuspendQueryScope,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/api/admin_finance_auto_suspend.query_keys';
import { useAdminFinanceAutoSuspendMutations } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/hooks/useAdminFinanceAutoSuspendMutations';
import type { AdminFinanceAutoSuspendConfig } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';
import {
  ADMIN_FINANCE_DEFAULT_AUTO_SUSPEND_CONFIG,
  mapSuspendedMemberRow,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/adminFinanceAutoSuspendMapper';
import type { AdminFinanceAutoSuspendSuspendedStudent } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';

function buildSessionScope(branchId?: string): AdminFinanceAutoSuspendQueryScope {
  const user = getCurrentUser('admin');
  return {
    branchId: branchId ?? 'all',
    libraryId: user?.libraryId ?? null,
    userId: user?.userId ?? null,
    ...(user?.role ? { role: user.role } : {}),
  };
}

export function useAdminFinanceAutoSuspendData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  fallbackBranchId: string | undefined,
) {
  const [remindedStudents, setRemindedStudents] = useState<Record<string, string>>({});
  const [manualOverridesCount, setManualOverridesCount] = useState(0);
  const [lastRestoredStudent, setLastRestoredStudent] = useState<AdminFinanceAutoSuspendSuspendedStudent | null>(null);
  const scope = buildSessionScope(selectedBranchId);
  const scopeKey = buildAutoSuspendScopeKey(scope);
  const prevRulesScopeRef = useRef(scopeKey);
  const prevMembersScopeRef = useRef(scopeKey);

  const rulesQuery = useQuery({
    queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.rules(scope),
    placeholderData: (previousData) => {
      if (prevRulesScopeRef.current !== scopeKey) {
        prevRulesScopeRef.current = scopeKey;
        return undefined;
      }
      return previousData;
    },
    queryFn: () => fetchAdminAutoSuspendRules(selectedBranchId),
  });

  const membersQuery = useQuery({
    queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.suspendedMembers(scope),
    placeholderData: (prev) => (prevMembersScopeRef.current !== scopeKey ? ((prevMembersScopeRef.current = scopeKey), undefined) : prev),
    queryFn: async () => {
      const first = await fetchAdminSuspendedMembersPage(selectedBranchId, 1, 100);
      const totalPages = Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? first.items.length) / 100)) || 1);
      const maxPages = Math.min(totalPages, 50);
      const items = [...first.items];
      for (let p = 2; p <= maxPages; p++) {
        items.push(...(await fetchAdminSuspendedMembersPage(selectedBranchId, p, 100)).items);
      }
      return { items, total: first.meta?.total ?? items.length, truncated: totalPages > maxPages };
    },
  });

  const { suspended, memberUuidMap } = useMemo(() => {
    const rows = membersQuery.data?.items ?? [];
    const uuidMap: Record<number, string> = {};
    const list = rows
      .filter((raw) => String(raw.status ?? '').toUpperCase() === 'SUSPENDED')
      .map((raw, idx) => mapSuspendedMemberRow(raw as Record<string, unknown>, idx, selectedBranchName, uuidMap));
    return { suspended: list, memberUuidMap: uuidMap };
  }, [membersQuery.data, selectedBranchName]);

  const config: AdminFinanceAutoSuspendConfig = useMemo(() => {
    const firstRule = rulesQuery.data?.[0];
    const graceDays = firstRule?.overdueGraceDays ?? firstRule?.graceDays ?? firstRule?.daysBeforeSuspend;
    const maxAbsentDays = firstRule?.maxConsecutiveAbsentDays ?? firstRule?.absenteeThresholdDays;
    const releaseSeat = firstRule?.releaseSeatOnSuspend ?? firstRule?.autoReleaseSeat;
    const ruleEnabled = typeof firstRule?.enabled === 'boolean' ? firstRule.enabled : true;
    return {
      ...ADMIN_FINANCE_DEFAULT_AUTO_SUSPEND_CONFIG,
      enabled: ruleEnabled,
      daysBeforeSuspend: typeof graceDays === 'number' ? graceDays : ADMIN_FINANCE_DEFAULT_AUTO_SUSPEND_CONFIG.daysBeforeSuspend,
      ...(typeof maxAbsentDays === 'number' ? { maxConsecutiveAbsentDays: maxAbsentDays } : {}),
      ...(typeof releaseSeat === 'boolean' ? { releaseSeatOnSuspend: releaseSeat } : {}),
      currentlySuspended: suspended.length,
      manualRestores: manualOverridesCount,
    };
  }, [rulesQuery.data, suspended.length, manualOverridesCount]);

  const mutations = useAdminFinanceAutoSuspendMutations({
    scope,
    selectedBranchId,
    fallbackBranchId,
    enabled: config.enabled ?? true,
    daysBeforeSuspend: config.daysBeforeSuspend,
    maxConsecutiveAbsentDays: config.maxConsecutiveAbsentDays,
    releaseSeatOnSuspend: config.releaseSeatOnSuspend,
    memberUuidMap,
    onManualRestore: (student) => {
      setManualOverridesCount((prev) => prev + 1);
      setLastRestoredStudent(student);
    },
  });

  const handleWhatsAppSentSuccess = (studentId: number) => {
    const key = memberUuidMap[studentId] ?? String(studentId);
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setRemindedStudents((prev) => ({ ...prev, [key]: timeStr }));
  };

  const refetch = async () => {
    await Promise.all([rulesQuery.refetch(), membersQuery.refetch()]);
  };

  return {
    config,
    suspended,
    remindedStudents,
    lastRestoredStudent,
    dismissLastRestored: () => setLastRestoredStudent(null),
    isLoading: rulesQuery.isPending || membersQuery.isPending,
    isError: rulesQuery.isError || membersQuery.isError,
    error: rulesQuery.error ?? membersQuery.error,
    isMutating: mutations.isMutating,
    refetch,
    handleRestoreStudent: mutations.handleRestoreStudent,
    handleToggleGraceDays: mutations.handleToggleGraceDays,
    handleToggleEnabled: mutations.handleToggleEnabled,
    handleToggleReleaseSeat: mutations.handleToggleReleaseSeat,
    handleSavePolicyThresholds: mutations.handleSavePolicyThresholds,
    handleRunAutoSuspend: mutations.handleRunAutoSuspend,
    handleWhatsAppSentSuccess,
  };
}
