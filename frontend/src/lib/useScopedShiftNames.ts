'use client';
// RESPONSIBILITY: Generic tenant/branch/user-scoped React Query hook fetching active shift names from a caller-owned GET /shifts URL.

import { apiFetch } from '@/lib/api';
import { getCurrentUser, type AuthRole } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

export interface ScopedShiftOption {
  id: string;
  name: string;
  startTime?: string;
  endTime?: string;
}

/** Fetches active branch shifts from a submodule's own GET /shifts endpoint with tenant/branch/user cache scope. */
export function useScopedShiftNames(shiftsUrl: string, queryKeyPrefix: string, role?: AuthRole): string[] {
  const user = getCurrentUser(role);
  const scopeKey = `${user?.tenantId ?? user?.libraryId ?? 'anon'}:${user?.branchId ?? 'all'}:${user?.id ?? 'anon'}`;
  const query = useQuery({
    queryKey: [queryKeyPrefix, 'shifts', scopeKey],
    staleTime: 60_000,
    queryFn: async (): Promise<ScopedShiftOption[]> => {
      const res = await apiFetch<ScopedShiftOption[]>(shiftsUrl, { method: 'GET' });
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });
  return useMemo(() => {
    const names = (query.data ?? []).map((s) => String(s.name ?? '').trim()).filter(Boolean);
    return Array.from(new Set(names));
  }, [query.data]);
}
