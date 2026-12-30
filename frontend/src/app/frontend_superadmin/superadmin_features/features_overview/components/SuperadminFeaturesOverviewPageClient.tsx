// RESPONSIBILITY: Thin orchestrator client component for SuperAdmin Feature & Module Governance with honest hierarchy notice & child-override conflict guard.
'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ALL_PORTAL_SUBMODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview_portal_catalog';
import { countScopedOverrides, findConflictingChildOverrides } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overrides_helpers';
import { useSuperadminFeaturesOverviewState } from '@/app/frontend_superadmin/superadmin_features/features_overview/hooks/useSuperadminFeaturesOverviewState';
import { useSuperadminFeaturesOverviewConfirm } from '@/app/frontend_superadmin/superadmin_features/features_overview/hooks/useSuperadminFeaturesOverviewConfirm';
import SuperadminFeaturesOverviewHeaderKpis from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewHeaderKpis';
import SuperadminFeaturesOverviewErrorFallback from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewErrorFallback';
import SuperadminFeaturesOverviewScopeSelector from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewScopeSelector';
import SuperadminFeaturesOverviewCategoryTabs from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewCategoryTabs';
import SuperadminFeaturesOverviewPortalTabs from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewPortalTabs';
import SuperadminFeaturesOverviewModuleCard from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewModuleCard';
import SuperadminFeaturesOverviewMatrixTable from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewMatrixTable';
import SuperadminFeaturesOverviewOverrideModal from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewOverrideModal';
import SuperadminFeaturesOverviewConfirmModal from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewConfirmModal';
import SuperadminFeaturesOverviewSectionBoundary from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewSectionBoundary';

export default function SuperadminFeaturesOverviewPageClient() {
  const t = useTranslations('SUPERADMIN_FEATURES_OVERVIEW_COPY');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const {
    overrides, portalTab, setPortalTab, bundleCount, adminCount, managerCount, totalCatalogCount,
    selectedTenantId, selectedBranchId, selectedTenant, selectedBranch,
    categoryFilter, planFilter, planStateFilter, searchQuery, notification, isOverrideModalOpen, targetModule,
    computedModules, filteredModules, tenantsList,
    setSelectedTenantId, setSelectedBranchId, setCategoryFilter, setPlanFilter, setPlanStateFilter, setSearchQuery,
    togglePlatformDefault, togglePlanEntitlement, toggleLibraryModule, resetModuleOverride,
    clearOverridesByIds, enableAllForCurrentScope, disableAllForCurrentScope, resetAllForCurrentScope, setGlobalAll,
    saveOverride, removeOverride, openOverrideModalForModule, closeOverrideModal,
    isRefreshing, loadError, refreshAll,
  } = useSuperadminFeaturesOverviewState();

  const { dialogState, requestConfirm, closeConfirm, handleConfirmed } = useSuperadminFeaturesOverviewConfirm();
  const isGlobalScope = selectedTenantId === 'global';

  const scopedOverridesCount = useMemo(
    () => countScopedOverrides(overrides, portalTab, selectedTenantId, selectedBranchId),
    [overrides, portalTab, selectedTenantId, selectedBranchId],
  );

  const handleToggleLibraryModuleGuarded = (moduleId: string) => {
    if (isGlobalScope || !selectedTenant || portalTab !== 'BOTH') {
      toggleLibraryModule(moduleId);
      return;
    }
    const branchId = selectedBranchId !== 'all' ? selectedBranch?.id : undefined;
    const conflicting = findConflictingChildOverrides(overrides, selectedTenant.id, moduleId, ALL_PORTAL_SUBMODULES, branchId);
    if (conflicting.length === 0) {
      toggleLibraryModule(moduleId);
      return;
    }
    const bundleName = computedModules.find((m) => m.module.id === moduleId)?.module.name ?? moduleId;
    requestConfirm({
      title: t('confirm_child_override_title'),
      message: t('confirm_child_override_message', { count: conflicting.length, name: bundleName }),
      confirmLabel: t('confirm_child_override_label'),
      isDestructive: false,
      onConfirm: () => {
        void clearOverridesByIds(conflicting.map((c) => c.id));
        toggleLibraryModule(moduleId);
      },
    });
  };

  const handleDeleteOverride = (overrideId: string) => {
    requestConfirm({
      title: t('confirm_remove_title'),
      message: t('confirm_remove_message'),
      confirmLabel: t('confirm_remove_label'),
      isDestructive: false,
      onConfirm: () => removeOverride(overrideId),
    });
  };

  return (
    <div className="space-y-6">
      {notification && (
        <div role="status" aria-live="polite" className="fixed bottom-5 right-5 z-30 p-3.5 rounded-2xl border border-border bg-overlay text-text-primary shadow-dialog flex items-center gap-3 text-xs motion-safe:animate-in motion-safe:slide-in-from-bottom motion-safe:duration-200">
          {notification.type === 'success' ? (
            <CheckCircle2 size={18} className="text-success-text shrink-0" aria-hidden="true" />
          ) : (
            <Info size={18} className="text-info-text shrink-0" aria-hidden="true" />
          )}
          <span className="font-semibold">{notification.message}</span>
        </div>
      )}

      <SuperadminFeaturesOverviewSectionBoundary sectionName={t('boundary_kpis')}>
        <SuperadminFeaturesOverviewHeaderKpis
          platformStates={computedModules.map((m) => m.state)}
          overrides={overrides}
          totalCatalogCount={totalCatalogCount}
          activeTabCount={computedModules.length}
          scopedOverridesCount={scopedOverridesCount}
          onRefresh={() => void refreshAll()}
          isRefreshing={isRefreshing}
        />
      </SuperadminFeaturesOverviewSectionBoundary>

      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-info-bg px-4 py-2.5 text-xs text-info-text">
        <Info size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t('governance_honesty_notice')}</span>
      </div>

      {loadError && (
        <SuperadminFeaturesOverviewErrorFallback error={loadError} resetErrorBoundary={() => void refreshAll()} />
      )}

      <SuperadminFeaturesOverviewScopeSelector
        tenantsList={tenantsList} selectedTenantId={selectedTenantId} selectedBranchId={selectedBranchId}
        selectedTenant={selectedTenant} selectedBranch={selectedBranch}
        onSelectTenant={setSelectedTenantId} onSelectBranch={setSelectedBranchId}
        onEnableAll={enableAllForCurrentScope} onDisableAll={disableAllForCurrentScope} onResetAll={resetAllForCurrentScope}
        onGlobalEnableAll={() => requestConfirm({
          title: 'Enable All Modules Globally?',
          message: 'This turns ON Platform Default for every non-core module in the active tab across all libraries.',
          confirmLabel: 'Enable All',
          isDestructive: false,
          onConfirm: () => { void setGlobalAll(true); },
        })}
        onGlobalDisableAll={() => requestConfirm({
          title: 'Disable All Non-Core Modules Globally?',
          message: 'This turns OFF Platform Default for every non-core module in the active tab across all libraries. Core modules remain locked ON.',
          confirmLabel: 'Disable All',
          isDestructive: true,
          onConfirm: () => { void setGlobalAll(false); },
        })}
      />

      <SuperadminFeaturesOverviewPortalTabs
        activeTab={portalTab} onChangeTab={setPortalTab}
        bundleCount={bundleCount} adminCount={adminCount} managerCount={managerCount}
      />

      <SuperadminFeaturesOverviewCategoryTabs
        categoryFilter={categoryFilter} searchQuery={searchQuery} viewMode={viewMode}
        totalCount={computedModules.length} filteredCount={filteredModules.length}
        planFilter={planFilter} planStateFilter={planStateFilter}
        onCategoryChange={setCategoryFilter} onSearchChange={setSearchQuery} onViewModeChange={setViewMode}
        onPlanFilterChange={setPlanFilter} onPlanStateFilterChange={setPlanStateFilter}
      />

      <SuperadminFeaturesOverviewSectionBoundary sectionName={t('boundary_catalog')}>
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredModules.map(({ module: mod, state, effective }) => (
              <SuperadminFeaturesOverviewModuleCard
                key={mod.id} module={mod} state={state} effective={effective} isGlobalScope={isGlobalScope}
                onTogglePlatformDefault={togglePlatformDefault} onTogglePlanEntitlement={togglePlanEntitlement}
                onToggleLibraryModule={handleToggleLibraryModuleGuarded} onResetLibraryModule={resetModuleOverride}
                onOpenOverride={openOverrideModalForModule}
              />
            ))}
          </div>
        ) : (
          <SuperadminFeaturesOverviewMatrixTable
            items={filteredModules} isGlobalScope={isGlobalScope}
            onTogglePlatformDefault={togglePlatformDefault} onTogglePlanEntitlement={togglePlanEntitlement}
            onToggleLibraryModule={handleToggleLibraryModuleGuarded} onResetLibraryModule={resetModuleOverride}
            onOpenOverride={openOverrideModalForModule}
          />
        )}
      </SuperadminFeaturesOverviewSectionBoundary>

      {isOverrideModalOpen && targetModule && (
        <SuperadminFeaturesOverviewOverrideModal
          module={targetModule} tenants={tenantsList} overrides={overrides}
          currentTenantId={selectedTenantId} onClose={closeOverrideModal}
          onSave={saveOverride} onDelete={handleDeleteOverride}
        />
      )}

      <SuperadminFeaturesOverviewConfirmModal dialogState={dialogState} onConfirm={handleConfirmed} onCancel={closeConfirm} />
    </div>
  );
}
