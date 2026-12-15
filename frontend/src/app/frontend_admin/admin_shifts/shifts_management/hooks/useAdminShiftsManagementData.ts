'use client';

import { ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.query_keys';
import { fetchAdminShifts } from '@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.api';
import { useAdminShiftsManagementMutations } from '@/app/frontend_admin/admin_shifts/shifts_management/hooks/useAdminShiftsManagementMutations';
import { mapShiftRow } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/adminShiftsManagementMapper';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

export function useAdminShiftsManagementData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  branches: readonly { id: string; name: string }[],
) {
  const shiftsQuery = useQuery({
    queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.list({ branchId: selectedBranchId }),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await fetchAdminShifts(selectedBranchId, 1, 100);
      if (!res.success) throw new Error(res.message || 'Failed to load shifts');
      const rows = Array.isArray(res.data)
        ? res.data
        : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
          ? (res.data as { items: unknown[] }).items
          : [];
      return rows as Record<string, unknown>[];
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
