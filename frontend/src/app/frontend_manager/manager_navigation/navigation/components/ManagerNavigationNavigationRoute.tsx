'use client';
// RESPONSIBILITY: Render the manager role shell layout wrapping sidebar, header, feature entitlement gate, and main content area.

import { QueryClientContext } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { useCallback, useContext, useState, type ReactNode } from 'react';

import { ManagerNavigationFeatureFallback } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationFeatureFallback';
import ManagerNavigationHeader from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNavigationHeader';
import '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNavigationManager_navigation.css';
import ManagerNavigationSidebar from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNavigationSidebar';
import { MANAGER_NAVIGATION_NAVIGATION_ROUTES } from '@/app/frontend_manager/manager_navigation/navigation/config/manager_navigation_navigation.url_config';
import { resolveManagerModuleIdForPath } from '@/app/frontend_manager/manager_navigation/navigation/constants/ManagerFeatureModuleMap';
import { useManagerFeatureEntitlements } from '@/app/frontend_manager/manager_navigation/navigation/hooks/useManagerFeatureEntitlements';
import type { ManagerNavigationRouteProps } from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';

interface ShellFrameProps {
  readonly collapsed: boolean;
  readonly onToggle: () => void;
  readonly mobileOpen: boolean;
  readonly onMobileOpen: () => void;
  readonly onMobileClose: () => void;
  readonly lockedHrefs: readonly string[];
  readonly hiddenHrefs: readonly string[];
  readonly content: ReactNode;
}

function ManagerShellFrame(props: ShellFrameProps) {
  return (
    <div className="mgr-theme" data-testid="manager-role-shell">
      <div className="mgr-shell-flex">
        <ManagerNavigationSidebar
          collapsed={props.collapsed}
          onToggle={props.onToggle}
          mobileOpen={props.mobileOpen}
          onMobileClose={props.onMobileClose}
          lockedHrefs={props.lockedHrefs}
          hiddenHrefs={props.hiddenHrefs}
        />
        <div className={`mgr-main-offset${props.collapsed ? ' mgr-main-offset-collapsed' : ''}`}>
          <ManagerNavigationHeader collapsed={props.collapsed} onMobileOpen={props.onMobileOpen} />
          <main className="mgr-shell-content" data-testid="manager-main-content">
            {props.content}
          </main>
        </div>
      </div>
    </div>
  );
}

function ManagerShellLiveBridge({
  pathname,
  pageContent,
  collapsed,
  onToggle,
  mobileOpen,
  onMobileOpen,
  onMobileClose,
}: Omit<ShellFrameProps, 'lockedHrefs' | 'hiddenHrefs' | 'content'> & {
  readonly pathname: string;
  readonly pageContent: ReactNode;
}) {
  const state = useManagerFeatureEntitlements();
  const activeModuleId = resolveManagerModuleIdForPath(pathname);
  const activeDecision = activeModuleId ? state.getDecision(activeModuleId) : null;
  const visibility = activeDecision?.visibility ?? (activeModuleId ? state.getVisibility(activeModuleId) : 'VISIBLE');
  const gatedContent =
    visibility === 'LOCKED' || visibility === 'HIDDEN' ? (
      <ManagerNavigationFeatureFallback mode={visibility} planTier={state.planTier} reason={activeDecision?.reason} />
    ) : (
      pageContent
    );
  return (
    <ManagerShellFrame
      collapsed={collapsed}
      onToggle={onToggle}
      mobileOpen={mobileOpen}
      onMobileOpen={onMobileOpen}
      onMobileClose={onMobileClose}
      lockedHrefs={state.lockedHrefs}
      hiddenHrefs={state.hiddenHrefs}
      content={gatedContent}
    />
  );
}

export function ManagerNavigationRoute({ children }: ManagerNavigationRouteProps) {
  const pathname = usePathname();
  const queryClient = useContext(QueryClientContext);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const toggleCollapsed = useCallback(() => setCollapsed((current) => !current), []);
  const openMobile = useCallback(() => setMobileOpen(true), []);

  const isManagerNavigationRoute =
    pathname === MANAGER_NAVIGATION_NAVIGATION_ROUTES.ROOT ||
    pathname.startsWith(`${MANAGER_NAVIGATION_NAVIGATION_ROUTES.ROOT}/`) ||
    pathname === MANAGER_NAVIGATION_NAVIGATION_ROUTES.PUBLIC_ROOT ||
    pathname.startsWith(`${MANAGER_NAVIGATION_NAVIGATION_ROUTES.PUBLIC_ROOT}/`);
  if (!isManagerNavigationRoute) return <>{children}</>;

  if (!queryClient) {
    return (
      <ManagerShellFrame
        collapsed={collapsed}
        onToggle={toggleCollapsed}
        mobileOpen={mobileOpen}
        onMobileOpen={openMobile}
        onMobileClose={closeMobile}
        lockedHrefs={[]}
        hiddenHrefs={[]}
        content={children}
      />
    );
  }

  return (
    <ManagerShellLiveBridge
      pathname={pathname}
      pageContent={children}
      collapsed={collapsed}
      onToggle={toggleCollapsed}
      mobileOpen={mobileOpen}
      onMobileOpen={openMobile}
      onMobileClose={closeMobile}
    />
  );
}
