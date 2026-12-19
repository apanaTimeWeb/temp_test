// RESPONSIBILITY: Own module-local viewport, route-verification, and accessible mobile-sidebar lifecycle for navigation shell.
// FLOW: SuperadminNavigationShellMain -> useSuperadminNavigationShellState -> useSuperadminNavigationShellContext -> returned state and actions.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { SUPERADMIN_NAVIGATION_SHELL_ROUTES as __SUPERADMIN_NAVIGATION_SHELL_ROUTES } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_shell.url_config';
import { isSuperadminProtectedPath } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/constants/SuperadminNavigationShellRouteConstants';
import { useSuperadminNavigationShellContext } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/hooks/useSuperadminNavigationShellContext';

export function useSuperadminNavigationShellState() {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [verifiedPath, setVerifiedPath] = useState<string | null>(pathname);
  const isSuperadminRoute = isSuperadminProtectedPath(pathname);

  const {
    setUserName,
    setUserEmail,
    refreshShellContext,
    ...contextState
  } = useSuperadminNavigationShellContext();

  useEffect(() => {
    const media = window.matchMedia('(max-width: 1023px)');
    const updateViewport = () => setIsMobileViewport(media.matches);
    updateViewport();
    media.addEventListener('change', updateViewport);
    return () => media.removeEventListener('change', updateViewport);
  }, []);

  useEffect(() => {
    if (!isSuperadminRoute) return;
    const user = getCurrentUser('superadmin');
    if (!user) {
      if (process.env.NODE_ENV === 'production') {
        setVerifiedPath(null);
        router.replace(
          `${__SUPERADMIN_NAVIGATION_SHELL_ROUTES.SUPERADMIN_NAVIGATION_URLS.AUTH_LOGIN}?returnTo=${encodeURIComponent(pathname)}&reason=unauthenticated`,
        );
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
      if (typeof user.name === 'string' && user.name.trim().length > 0) setUserName(user.name);
      if (typeof user.email === 'string' && user.email.trim().length > 0) setUserEmail(user.email);
      setVerifiedPath(pathname);
    }
    void refreshShellContext();
  }, [pathname, isSuperadminRoute, router, refreshShellContext, setUserName, setUserEmail]);

  useEffect(() => {
    if (!sidebarOpen || !isMobileViewport) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const getControls = () =>
      Array.from<HTMLElement>(
        document.querySelectorAll<HTMLElement>(
          '#superadmin-navigation-sidebar a[href], #superadmin-navigation-sidebar button:not([disabled]), #superadmin-navigation-sidebar [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.getAttribute('aria-hidden') !== 'true');
    getControls()[0]?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSidebarOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const controls = getControls();
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [sidebarOpen, isMobileViewport]);

  const toggleSidebar = useCallback(() => {
    if (isMobileViewport) setSidebarOpen((o) => !o);
    else setSidebarCollapsed((c) => !c);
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
    isSuperadminRoute,
    ...contextState,
  };
}
