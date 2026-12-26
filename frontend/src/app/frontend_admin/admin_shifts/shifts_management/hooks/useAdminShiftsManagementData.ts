'use client';
// DATA FLOW: AdminShiftsManagementPage -> useAdminShiftsManagementData -> admin_shifts_management.api -> backend.

import { fetchAdminShifts } from '@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.api';
import {
  ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS,
  buildShiftsManagementScopeKey,
  type AdminShiftsManagementQueryScope,
} from '@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.query_keys';
import { useAdminShiftsManagementMutations } from '@/app/frontend_admin/admin_shifts/shifts_management/hooks/useAdminShiftsManagementMutations';
import { mapShiftRow } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/adminShiftsManagementMapper';
import { toShiftsApiError } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/resolveAdminShiftsManagementErrorMessage';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useRef } from 'react';

function buildSessionScope(branchId?: string): AdminShiftsManagementQueryScope {
  const user = getCurrentUser('admin');
  const scope: AdminShiftsManagementQueryScope = { branchId };
  if (user?.libraryId) scope.libraryId = user.libraryId;
  if (user?.userId) scope.userId = user.userId;
  if (user?.role) scope.role = user.role;
  return scope;
}

export function useAdminShiftsManagementData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  branches: readonly { id: string; name: string }[],
) {
  const scope = buildSessionScope(selectedBranchId);
  const scopeKey = buildShiftsManagementScopeKey(scope);
  const prevScopeKeyRef = useRef(scopeKey);

  const shiftsQuery = useQuery({
    queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.list(scope),
    placeholderData: (previousData) => {
      if (prevScopeKeyRef.current !== scopeKey) {
        prevScopeKeyRef.current = scopeKey;
        return undefined;
      }
      return previousData;
    },
    queryFn: async () => {
      const readRows = (data: unknown): Record<string, unknown>[] =>
        (Array.isArray(data)
          ? data
          : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
            ? (data as { items: unknown[] }).items
            : []) as Record<string, unknown>[];
      const first = await fetchAdminShifts(selectedBranchId, 1, 100);
      if (!first.success) throw toShiftsApiError(first, 'Failed to load shifts');
      const byId = new Map<string, Record<string, unknown>>();
      readRows(first.data).forEach((r, i) => byId.set(String(r.id ?? `0-${i}`), r));
      const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / 100)) || 1));
      for (let p = 2; p <= totalPages; p++) {
        const next = await fetchAdminShifts(selectedBranchId, p, 100);
        if (!next.success) throw toShiftsApiError(next, 'Failed to load shifts');
        readRows(next.data).forEach((r, i) => byId.set(String(r.id ?? `${p}-${i}`), r));
      }
      return Array.from(byId.values());
    },
  });

  const shifts = useMemo(() => {
    const branchNameById = new Map((branches ?? []).map((b) => [b.id, b.name]));
    return (shiftsQuery.data ?? []).map((raw) => mapShiftRow(raw, branchNameById, selectedBranchName));
  }, [shiftsQuery.data, branches, selectedBranchName]);

  const mutations = useAdminShiftsManagementMutations(shifts, selectedBranchId);

  return {
    shifts,
    isLoading: shiftsQuery.isLoading,
    isError: shiftsQuery.isError,
    error: shiftsQuery.error,
    refetch: shiftsQuery.refetch,
    ...mutations,
  };
}
