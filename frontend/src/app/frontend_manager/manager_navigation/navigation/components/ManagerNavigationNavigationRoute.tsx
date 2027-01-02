'use client';
// RESPONSIBILITY: Render the manager role shell layout wrapping sidebar, header, feature entitlement gate, and main content area.

import { QueryClientContext } from '@tanstack/react-query';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';
import { useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { getAuthToken } from '@/lib/auth';

import { ManagerNavigationFeatureFallback } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationFeatureFallback';
import ManagerNavigationHeader from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNavigationHeader';
import '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNavigationManager_navigation.css';
import ManagerNavigationSidebar from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNavigationSidebar';
import { ManagerNavigationShellErrorBoundary } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationShellErrorBoundary';
import { MANAGER_NAVIGATION_NAVIGATION_ROUTES } from '@/app/frontend_manager/manager_navigation/navigation/config/manager_navigation_navigation.url_config';
import { resolveManagerModuleIdForPath } from '@/app/frontend_manager/manager_navigation/navigation/constants/ManagerFeatureModuleMap';
import { useManagerFeatureEntitlements } from '@/app/frontend_manager/manager_navigation/navigation/hooks/useManagerFeatureEntitlements';
import type {
  ManagerNavigationRouteProps,
  ManagerNavigationShellFrameProps,
} from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';

const BILLING_RECOVERY_MODULES = new Set([
  'manager:settings-help-support',
  'manager:settings-security',
]);

function ManagerShellFrame(props: ManagerNavigationShellFrameProps) {
  const tManagerUi = useTranslations('manager.manager_navigation.ui');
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
            <ManagerNavigationShellErrorBoundary
              title={tManagerUi('shell_error_title')}
              description={tManagerUi('shell_error_description')}
              reloadLabel={tManagerUi('shell_error_reload')}
            >
              {props.content}
            </ManagerNavigationShellErrorBoundary>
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
}: Omit<ManagerNavigationShellFrameProps, 'lockedHrefs' | 'hiddenHrefs' | 'content'> & {
  readonly pathname: string;
  readonly pageContent: ReactNode;
}) {
  const tManagerUi = useTranslations('manager.manager_navigation.ui');
  const tErrors = useTranslations('manager.manager_navigation.errors');
  const state = useManagerFeatureEntitlements();
  const activeModuleId = resolveManagerModuleIdForPath(pathname);
  const isRecoveryRoute = activeModuleId !== null && BILLING_RECOVERY_MODULES.has(activeModuleId);
  const activeDecision = activeModuleId ? state.getDecision(activeModuleId) : null;

  let gatedContent: ReactNode = pageContent;
  if (state.isPending && !isRecoveryRoute) {
    gatedContent = (
      <section
        role="status"
        aria-busy="true"
        data-testid="manager-entitlements-loading"
        className="mx-auto my-12 min-h-64 max-w-lg rounded-2xl border border-border bg-card p-6 text-center shadow-card"
      >
        <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-surface motion-safe:animate-pulse" />
        <div className="mx-auto mb-3 h-5 w-48 rounded bg-surface motion-safe:animate-pulse" />
        <div className="mx-auto h-4 w-64 rounded bg-surface motion-safe:animate-pulse" />
        <p className="mt-4 text-sm text-text-secondary">{tManagerUi('entitlements_loading')}</p>
      </section>
    );
  } else if (state.isError && !isRecoveryRoute) {
    gatedContent = (
      <section
        role="alert"
        data-testid="manager-entitlements-error"
        className="mx-auto my-12 max-w-lg rounded-2xl border border-border bg-card p-6 text-center shadow-card"
      >
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-danger-bg text-danger-text">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <h1 className="text-lg font-bold text-text-primary">{tManagerUi('entitlements_error_title')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-text-secondary">
          {tManagerUi('entitlements_error_description')}
        </p>
        <button
          type="button"
          onClick={() => void state.refetch()}
          data-testid="manager-entitlements-retry"
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{tErrors('RETRY')}</span>
        </button>
      </section>
    );
  } else if (activeModuleId !== null && !isRecoveryRoute) {
    const visibility = activeDecision?.visibility ?? state.getVisibility(activeModuleId);
    if (visibility === 'LOCKED' || visibility === 'HIDDEN') {
      gatedContent = (
        <ManagerNavigationFeatureFallback
          mode={visibility}
          planTier={state.planTier}
          reason={activeDecision?.reason}
        />
      );
    }
  } else if (activeModuleId !== null && isRecoveryRoute && activeDecision?.visibility === 'HIDDEN') {
    gatedContent = (
      <ManagerNavigationFeatureFallback
        mode="HIDDEN"
        planTier={state.planTier}
        reason={activeDecision.reason}
      />
    );
  }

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

function resolveNonManagerRedirectTarget(): '/admin' | '/superadmin' | null {
  if (getAuthToken('manager')) return null;
  if (getAuthToken('admin')) return '/admin';
  if (getAuthToken('superadmin')) return '/superadmin';
  return null;
}

export function ManagerNavigationRoute({ children }: ManagerNavigationRouteProps) {
  const tManagerUi = useTranslations('manager.manager_navigation.ui');
  const pathname = usePathname();
  const queryClient = useContext(QueryClientContext);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [redirectTarget, setRedirectTarget] = useState<'/admin' | '/superadmin' | null>(null);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const toggleCollapsed = useCallback(() => setCollapsed((current) => !current), []);
  const openMobile = useCallback(() => setMobileOpen(true), []);

  const isManagerNavigationRoute =
    pathname === MANAGER_NAVIGATION_NAVIGATION_ROUTES.ROOT ||
    pathname.startsWith(`${MANAGER_NAVIGATION_NAVIGATION_ROUTES.ROOT}/`) ||
    pathname === MANAGER_NAVIGATION_NAVIGATION_ROUTES.PUBLIC_ROOT ||
    pathname.startsWith(`${MANAGER_NAVIGATION_NAVIGATION_ROUTES.PUBLIC_ROOT}/`);

  useEffect(() => {
    if (!isManagerNavigationRoute) {
      setRedirectTarget(null);
      return;
    }
    const target = resolveNonManagerRedirectTarget();
    setRedirectTarget(target);
    if (target) {
      window.location.replace(target);
    }
  }, [isManagerNavigationRoute, pathname]);

  if (!isManagerNavigationRoute) return <>{children}</>;

  if (redirectTarget) {
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid="manager-shell-role-redirect"
        className="flex min-h-screen items-center justify-center bg-page text-sm text-text-secondary"
      >
        {tManagerUi('redirecting_to_portal')}
      </div>
    );
  }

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
