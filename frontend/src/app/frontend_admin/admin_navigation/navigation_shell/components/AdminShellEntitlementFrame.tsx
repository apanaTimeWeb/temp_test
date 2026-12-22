// RESPONSIBILITY: Connects Admin feature entitlements inside AdminShellRoute without coupling admin_navigation_sidebar to API hooks.
'use client';

import { QueryClientContext } from '@tanstack/react-query';
import { useContext, type ReactNode } from 'react';

import { AdminFeatureAccessFallback } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminFeatureAccessFallback';
import { resolveAdminModuleIdForPath } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminFeatureModuleMap';
import { useAdminFeatureEntitlements } from '@/app/frontend_admin/admin_navigation/navigation_shell/hooks/useAdminFeatureEntitlements';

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
  const activeDecision = activeModuleId ? state.getDecision(activeModuleId) : null;
  const visibility = activeDecision?.visibility ?? (activeModuleId ? state.getVisibility(activeModuleId) : 'VISIBLE');
  const gatedContent =
    visibility === 'LOCKED' || visibility === 'HIDDEN' ? (
      <AdminFeatureAccessFallback mode={visibility} planTier={state.planTier} reason={activeDecision?.reason} />
    ) : (
      pageContent
    );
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
