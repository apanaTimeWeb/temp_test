'use client';
// DATA FLOW: settings_security route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.
import { fetchAdminSecurityPolicy } from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api';
import { ADMIN_SECURITY_ACTIVE_SESSION_FIXTURES } from '@/app/frontend_admin/admin_settings/settings_security/config/admin_settings_security.demo_data';
import type { AdminSecurityTab } from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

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

export function useAdminSecurityPolicySessions(isDemoMode: boolean) {
  const [activeSessions, setActiveSessions] = useState(() => (isDemoMode ? [...ADMIN_SECURITY_ACTIVE_SESSION_FIXTURES] : []));

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminSecurityPolicy()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load security policy', { id: 'admin-settings-security-load-error' });
          return;
        }
        if (res.data && typeof res.data === 'object') {
          const remote = res.data as { activeSessions?: typeof ADMIN_SECURITY_ACTIVE_SESSION_FIXTURES };
          if (Array.isArray(remote.activeSessions) && remote.activeSessions.length > 0) {
            setActiveSessions(remote.activeSessions);
          }
        }
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load security policy', { id: 'admin-settings-security-load-error' });
        }
      });
    return () => { active = false; };
  }, [isDemoMode]);

  return [activeSessions, setActiveSessions] as const;
}
