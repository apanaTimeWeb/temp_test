'use client';
// DATA FLOW: settings_security route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.
import { ADMIN_SETTINGS_SECURITY_QUERY_KEYS } from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.query_keys';
import { fetchAdminSecurityPolicy } from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api';
import type { AdminSecurityTab } from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';

const TABS: readonly AdminSecurityTab[] = ['active-sessions', 'login-security', 'device-sessions', 'failed-logins', 'blocked-users', 'events', 'audit-trail'];

export default function useAdminSecurityTabState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const value = searchParams.get('view');
  const activeTab: AdminSecurityTab = TABS.includes(value as AdminSecurityTab) ? (value as AdminSecurityTab) : 'active-sessions';
  const setActiveTab = useCallback(
    (tab: AdminSecurityTab) => {
      const next = new URLSearchParams(searchParams.toString());
      next.set('view', tab);
      router.push(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );
  return [activeTab, setActiveTab] as const;
}

export interface AdminSecurityActiveSession {
  id: string;
  nameKey: string;
  roleKey: string;
  deviceKey: string;
  ip: string;
  current: boolean;
}

export function useAdminSecurityPolicySessions() {
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => ADMIN_SETTINGS_SECURITY_QUERY_KEYS.policy(), []);

  const policyQuery = useQuery({
    queryKey,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<readonly AdminSecurityActiveSession[]> => {
      const res = await fetchAdminSecurityPolicy();
      if (!res.success) {
        throw new Error(res.message || 'Failed to load security policy');
      }
      if (res.data && typeof res.data === 'object') {
        const remote = res.data as { activeSessions?: readonly AdminSecurityActiveSession[] };
        if (Array.isArray(remote.activeSessions)) {
          return remote.activeSessions;
        }
      }
      return [];
    },
  });

  const activeSessions = policyQuery.data ?? [];

  const setActiveSessions = useCallback(
    (updater: readonly AdminSecurityActiveSession[] | ((prev: readonly AdminSecurityActiveSession[]) => readonly AdminSecurityActiveSession[])) => {
      queryClient.setQueryData<readonly AdminSecurityActiveSession[]>(queryKey, (prev) => {
        const current = prev ?? [];
        return typeof updater === 'function' ? updater(current) : updater;
      });
    },
    [queryClient, queryKey],
  );

  return [activeSessions, setActiveSessions] as const;
}
