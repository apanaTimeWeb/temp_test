// RESPONSIBILITY: Connects Admin feature entitlements inside AdminShellRoute without coupling admin_navigation_sidebar to API hooks.
'use client';

import { QueryClientContext } from '@tanstack/react-query';
import { useContext, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

import { AdminFeatureAccessFallback } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminFeatureAccessFallback';
import { resolveAdminModuleIdForPath } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminFeatureModuleMap';
import { useAdminFeatureEntitlements } from '@/app/frontend_admin/admin_navigation/navigation_shell/hooks/useAdminFeatureEntitlements';

const RECOVERY_MODULES = new Set([
  'admin:settings-profile',
  'admin:settings-support',
  'admin:settings-security',
]);

export interface AdminShellEntitlementsProps {
  readonly lockedHrefs: readonly string[];
  readonly hiddenHrefs: readonly string[];
  readonly planTier: string | null;
}

interface AdminShellEntitlementFrameProps {
  readonly pathname: string | null;
  readonly children: (entitlements: AdminShellEntitlementsProps, content: ReactNode) => ReactNode;
  readonly pageContent: ReactNode;
}

const EMPTY_ENTITLEMENTS: AdminShellEntitlementsProps = {
  lockedHrefs: [],
  hiddenHrefs: [],
  planTier: null,
};

function AdminShellEntitlementLiveBridge({
  pathname,
  children,
  pageContent,
}: AdminShellEntitlementFrameProps) {
  const state = useAdminFeatureEntitlements();
  const activeModuleId = resolveAdminModuleIdForPath(pathname);
  const isRecoveryRoute = activeModuleId !== null && RECOVERY_MODULES.has(activeModuleId);
  const activeDecision = activeModuleId ? state.getDecision(activeModuleId) : null;
  let gatedContent: ReactNode = pageContent;
  if (state.isPending && !isRecoveryRoute) {
    gatedContent = (
      <section
        role="status"
        aria-busy="true"
        data-testid="admin-entitlements-loading"
        className="mx-auto my-12 min-h-64 max-w-lg rounded-2xl border border-border bg-card p-6 text-center shadow-card"
      >
        <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-surface motion-safe:animate-pulse" />
        <div className="mx-auto mb-3 h-5 w-48 rounded bg-surface motion-safe:animate-pulse" />
        <div className="mx-auto h-4 w-64 rounded bg-surface motion-safe:animate-pulse" />
        <p className="mt-4 text-sm text-text-secondary">Loading workspace permissions...</p>
      </section>
    );
  } else if (state.isError && !isRecoveryRoute) {
    gatedContent = (
      <section
        role="alert"
        data-testid="admin-entitlements-error"
        className="mx-auto my-12 max-w-lg rounded-2xl border border-border bg-card p-6 text-center shadow-card"
      >
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-danger-bg text-danger-text">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-text-primary">Unable to verify module access</h2>
        <p className="mt-2 text-sm text-text-secondary">Please retry loading your workspace entitlements.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-text-primary motion-safe:transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
          Retry
        </button>
      </section>
    );
  } else {
    const visibility = activeDecision?.visibility ?? (activeModuleId ? state.getVisibility(activeModuleId) : 'VISIBLE');
    if (visibility === 'LOCKED' || visibility === 'HIDDEN') {
      gatedContent = (
        <AdminFeatureAccessFallback mode={visibility} planTier={state.planTier} reason={activeDecision?.reason} />
      );
    }
  }
  return (
    <>
      {children(
        {
          lockedHrefs: state.lockedHrefs,
          hiddenHrefs: state.hiddenHrefs,
          planTier: state.planTier,
        },
        gatedContent,
      )}
    </>
  );
}

export function AdminShellEntitlementFrame({
  pathname,
  children,
  pageContent,
}: AdminShellEntitlementFrameProps) {
  const queryClient = useContext(QueryClientContext);
  if (!queryClient) {
    return <>{children(EMPTY_ENTITLEMENTS, pageContent)}</>;
  }
  return (
    <AdminShellEntitlementLiveBridge pathname={pathname} pageContent={pageContent}>
      {children}
    </AdminShellEntitlementLiveBridge>
  );
}
