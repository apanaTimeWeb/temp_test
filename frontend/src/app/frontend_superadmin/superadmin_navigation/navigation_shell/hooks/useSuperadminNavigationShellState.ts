// RESPONSIBILITY: Own module-local state or interaction logic for navigation shell; it does not imply persistence beyond verified contracts.
// FLOW: Feature component -> superadmin_navigation/navigation_shell/hooks/useSuperadminNavigationShellState.ts -> local state/typed dependencies -> returned state and actions.
'use client';
import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { readBrowserStorageItem } from '@/lib/browserStorage';
import { SUPERADMIN_NAVIGATION_SHELL_ROUTES as __SUPERADMIN_NAVIGATION_SHELL_ROUTES } from "@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_shell.url_config";
import { isSuperadminProtectedPath } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/constants/SuperadminNavigationShellRouteConstants';
import { readSuperadminNavigationDensity, writeSuperadminNavigationDensity, type SuperadminNavigationDensity } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/utils/SuperadminNavigationShellDensityStorage';
import {
  fetchNavigationShellAlerts,
  fetchNavigationShellContext,
  markAllNavigationShellAlertsRead,
  markNavigationShellAlertRead,
  updateNavigationShellPreferences,
} from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/api/superadmin_navigation_shell.api';
import type { NavigationShellAlertPayload } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/schemas/SuperadminNavigationShellSchema';

function hasAuthSessionToken(): boolean {
  const authTok = readBrowserStorageItem('auth_token');
  if (authTok.available && authTok.value && authTok.value.trim().length > 0) return true;
  const legacyTok = readBrowserStorageItem('token');
  return Boolean(legacyTok.available && legacyTok.value && legacyTok.value.trim().length > 0);
}

/** Owns route verification, live PostgreSQL shell context/alerts, density preference hydration, and accessible mobile-navigation lifecycle for the shell. 
 * @returns The module-owned state/actions or utility result consumed by the caller.
 */
export function useSuperadminNavigationShellState() {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [verifiedPath, setVerifiedPath] = useState<string | null>(pathname);
  const [density, setDensityState] = useState<SuperadminNavigationDensity>('comfortable');
  const [densityHydrated, setDensityHydrated] = useState(false);
  const [userName, setUserName] = useState<string>('Super Admin');
  const [userEmail, setUserEmail] = useState<string>('');
  const [userRole, setUserRole] = useState<string>('SUPERADMIN');
  const [userStatus, setUserStatus] = useState<string>('ACTIVE');
  const [alerts, setAlerts] = useState<NavigationShellAlertPayload[]>([]);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState<number>(0);
  const [isLoadingAlerts, setIsLoadingAlerts] = useState<boolean>(false);
  const [alertsError, setAlertsError] = useState<string>('');
  const isSuperadminRoute = isSuperadminProtectedPath(pathname);

  // Keep the off-canvas sidebar out of the accessibility tree only on viewport sizes where it is visually hidden.
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1023px)');
    const updateViewport = () => setIsMobileViewport(media.matches);
    updateViewport();
    media.addEventListener('change', updateViewport);
    return () => media.removeEventListener('change', updateViewport);
  }, []);

  // Effect contract: hydrate the versioned, non-sensitive density preference after mount to avoid server/client storage mismatches.
  useEffect(() => {
    setDensityState(readSuperadminNavigationDensity());
    setDensityHydrated(true);
  }, []);

  // Effect contract: persist density cache only after stored preference has been read.
  useEffect(() => {
    if (!densityHydrated) return;
    writeSuperadminNavigationDensity(density);
  }, [density, densityHydrated]);

  const setDensity = useCallback((nextDensity: SuperadminNavigationDensity) => {
    setDensityState(nextDensity);
    writeSuperadminNavigationDensity(nextDensity);
    if (hasAuthSessionToken()) {
      void updateNavigationShellPreferences(nextDensity).catch(() => {
        // Keep local responsive preference if backend sync rejects temporarily.
      });
    }
  }, []);

  const refreshShellContext = useCallback(async () => {
    if (!hasAuthSessionToken()) return;
    setIsLoadingAlerts(true);
    setAlertsError('');
    try {
      const ctx = await fetchNavigationShellContext();
      setUserName(ctx.name || 'Super Admin');
      setUserEmail(ctx.email || '');
      setUserRole(ctx.role || 'SUPERADMIN');
      setUserStatus(ctx.status || 'ACTIVE');
      setDensityState(ctx.density);
      setAlerts(ctx.alerts);
      setUnreadAlertsCount(ctx.unreadAlertsCount);
    } catch (err) {
      setAlertsError(err instanceof Error ? err.message : 'Failed to load shell context.');
    } finally {
      setIsLoadingAlerts(false);
    }
  }, []);

  const refreshAlerts = useCallback(async () => {
    if (!hasAuthSessionToken()) {
      setAlerts([]);
      setUnreadAlertsCount(0);
      return;
    }
    setIsLoadingAlerts(true);
    setAlertsError('');
    try {
      const res = await fetchNavigationShellAlerts(1, 20);
      setAlerts(res.items);
      setUnreadAlertsCount(res.unreadCount);
    } catch (err) {
      setAlertsError(err instanceof Error ? err.message : 'Failed to load notifications.');
    } finally {
      setIsLoadingAlerts(false);
    }
  }, []);

  const handleMarkAlertRead = useCallback(async (alertId: string) => {
    setAlerts((prev) => prev.map((item) => (item.id === alertId ? { ...item, unread: false } : item)));
    setUnreadAlertsCount((prev) => Math.max(0, prev - 1));
    if (hasAuthSessionToken()) {
      try {
        await markNavigationShellAlertRead(alertId);
      } catch (err) {
        setAlertsError(err instanceof Error ? err.message : 'Failed to mark notification read.');
      }
    }
  }, []);

  const handleMarkAllAlertsRead = useCallback(async () => {
    setAlerts((prev) => prev.map((item) => ({ ...item, unread: false })));
    setUnreadAlertsCount(0);
    if (hasAuthSessionToken()) {
      try {
        await markAllNavigationShellAlertsRead();
      } catch (err) {
        setAlertsError(err instanceof Error ? err.message : 'Failed to mark all notifications read.');
      }
    }
  }, []);

  // Effect contract: verify client session/role cleanly without fabricating mock users, and hydrate live backend context when authenticated.
  useEffect(() => {
    if (!isSuperadminRoute) return;
    const user = getCurrentUser();
    if (!user) {
      if (process.env.NODE_ENV === 'production') {
        setVerifiedPath(null);
        router.replace(`${__SUPERADMIN_NAVIGATION_SHELL_ROUTES.SUPERADMIN_NAVIGATION_URLS.AUTH_LOGIN}?returnTo=${encodeURIComponent(pathname)}&reason=unauthenticated`);
        return;
      }
      setVerifiedPath(pathname);
    } else if (user.role !== 'superadmin' && user.role !== 'SUPERADMIN' && user.role !== 'PLATFORM_ADMIN') {
      if (process.env.NODE_ENV === 'production') {
        setVerifiedPath(null);
        router.replace(__SUPERADMIN_NAVIGATION_SHELL_ROUTES.SUPERADMIN_NAVIGATION_URLS.FORBIDDEN);
        return;
      }
      setVerifiedPath(pathname);
    } else {
      if (typeof user.name === 'string' && user.name.trim().length > 0) {
        setUserName(user.name);
      }
      if (typeof user.email === 'string' && user.email.trim().length > 0) {
        setUserEmail(user.email);
      }
      setVerifiedPath(pathname);
    }
    void refreshShellContext();
  }, [pathname, isSuperadminRoute, router, refreshShellContext]);

  // Effect contract: trap keyboard focus in the open mobile navigation and restore the previously focused element on close.
  useEffect(() => {
    if (!sidebarOpen || !isMobileViewport) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const getFocusableNavigationControls = () => Array.from<HTMLElement>(
      document.querySelectorAll<HTMLElement>('#superadmin-navigation-sidebar a[href], #superadmin-navigation-sidebar button:not([disabled]), #superadmin-navigation-sidebar [tabindex]:not([tabindex="-1"])'),
    ).filter((element) => element.getAttribute('aria-hidden') !== 'true');
    getFocusableNavigationControls()[0]?.focus();
    const handleSidebarKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setSidebarOpen(false); return; }
      if (event.key !== 'Tab') return;
      const controls = getFocusableNavigationControls();
      const first = controls[0]; const last = controls[controls.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', handleSidebarKeyDown);
    return () => { document.removeEventListener('keydown', handleSidebarKeyDown); if (previouslyFocused?.isConnected) previouslyFocused.focus(); };
  }, [sidebarOpen, isMobileViewport]);

  const toggleSidebar = useCallback(() => {
    if (isMobileViewport) {
      setSidebarOpen((o) => !o);
    } else {
      setSidebarCollapsed((c) => !c);
    }
  }, [isMobileViewport]);

  return {
    pathname,
    router,
    sidebarOpen,
    setSidebarOpen,
    sidebarCollapsed,
    setSidebarCollapsed,
    toggleSidebar,
    isMobileViewport,
    verifiedPath,
    density,
    setDensity,
    isSuperadminRoute,
    userName,
    userEmail,
    userRole,
    userStatus,
    alerts,
    unreadAlertsCount,
    isLoadingAlerts,
    alertsError,
    refreshAlerts,
    handleMarkAlertRead,
    handleMarkAllAlertsRead,
  };
}
