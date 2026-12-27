'use client';

// RESPONSIBILITY: Loads active staff manager options for branch edit modal scoped to tenant (module-local).

import { fetchAdminSettingsBranchManagerOptionsEnvelope } from '@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.api';
import { ADMIN_SETTINGS_BRANCHES_QUERY_KEYS } from '@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.query_keys';
import type { AdminSettingsBranchManagerOption } from '@/app/frontend_admin/admin_settings/settings_branches/types/AdminSettingsBranchesTypes';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

export function useAdminSettingsBranchManagerOptions(branchId: string | undefined, enabled: boolean) {
  const currentUser = getCurrentUser?.('admin') ?? null;
  const role = typeof currentUser?.role === 'string' && currentUser.role ? currentUser.role : 'admin';
  const libraryId = typeof currentUser?.tenantId === 'string' ? currentUser.tenantId : (typeof currentUser?.libraryId === 'string' ? currentUser.libraryId : null);
  const userId = typeof currentUser?.id === 'string' ? currentUser.id : (typeof currentUser?.userId === 'string' ? currentUser.userId : null);
  const scope = useMemo(() => ({ role, libraryId, branchId: branchId ?? 'all', userId }), [role, libraryId, branchId, userId]);

  const query = useQuery({
    queryKey: ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.managerOptions(scope, branchId),
    enabled,
    queryFn: async (): Promise<AdminSettingsBranchManagerOption[]> => {
      if (typeof fetchAdminSettingsBranchManagerOptionsEnvelope !== 'function') return [];
      const res = await fetchAdminSettingsBranchManagerOptionsEnvelope(branchId);
      if (!res || !res.success || !Array.isArray(res.data)) return [];
      return res.data
        .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
        .map((row) => ({
          id: String(row.id ?? ''),
          name: String(row.name ?? '').trim(),
          roleLabel: typeof row.roleLabel === 'string' && row.roleLabel.trim() ? row.roleLabel.trim() : null,
          branchId: String(row.branchId ?? ''),
          status: String(row.status ?? 'ACTIVE'),
        }))
        .filter((opt) => opt.name.length > 0);
    },
  });

  return {
    options: query.data ?? [],
    isLoading: query.isPending && enabled,
  };
}
