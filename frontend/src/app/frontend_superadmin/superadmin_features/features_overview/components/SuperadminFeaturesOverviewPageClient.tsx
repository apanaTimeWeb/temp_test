// RESPONSIBILITY: Thin orchestrator client component for SuperAdmin Feature & Module Governance.
'use client';

import React, { useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { useSuperadminFeaturesOverviewState } from '@/app/frontend_superadmin/superadmin_features/features_overview/hooks/useSuperadminFeaturesOverviewState';
import { useSuperadminFeaturesOverviewConfirm } from '@/app/frontend_superadmin/superadmin_features/features_overview/hooks/useSuperadminFeaturesOverviewConfirm';
import SuperadminFeaturesOverviewHeaderKpis from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewHeaderKpis';
import SuperadminFeaturesOverviewErrorFallback from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewErrorFallback';
import SuperadminFeaturesOverviewScopeSelector from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewScopeSelector';
import SuperadminFeaturesOverviewCategoryTabs from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewCategoryTabs';
import SuperadminFeaturesOverviewModuleCard from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewModuleCard';
import SuperadminFeaturesOverviewMatrixTable from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewMatrixTable';
import SuperadminFeaturesOverviewOverrideModal from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewOverrideModal';
import SuperadminFeaturesOverviewConfirmModal from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewConfirmModal';

export default function SuperadminFeaturesOverviewPageClient() {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const {
    platformStates,
    overrides,
    selectedTenantId,
    selectedBranchId,
    selectedTenant,
    selectedBranch,
    categoryFilter,
    searchQuery,
    notification,
    isOverrideModalOpen,
    targetModule,
    computedModules,
    filteredModules,
    tenantsList,
    setSelectedTenantId,
    setSelectedBranchId,
    setCategoryFilter,
    setSearchQuery,
    togglePlatformDefault,
    togglePlanEntitlement,
    toggleLibraryModule,
    resetModuleOverride,
    enableAllForCurrentScope,
    disableAllForCurrentScope,
    resetAllForCurrentScope,
    saveOverride,
    removeOverride,
    openOverrideModalForModule,
    closeOverrideModal,
    isRefreshing,
    loadError,
    refreshAll,
  } = useSuperadminFeaturesOverviewState();

  const { dialogState, requestConfirm, closeConfirm, handleConfirmed } =
    useSuperadminFeaturesOverviewConfirm();

  // Direct toggle for platform killswitch with instant UI feedback and toast
  const handleTogglePlatform = (moduleId: string) => {
    togglePlatformDefault(moduleId);
  };

  // Guarded override deletion
  const handleDeleteOverride = (overrideId: string) => {
    requestConfirm({
      title: 'Remove Custom Override',
      message: 'This will restore default plan and platform governance rules for this library. Continue?',
      confirmLabel: 'Remove Override',
      isDestructive: false,
      onConfirm: () => removeOverride(overrideId),
    });
  };

  const isGlobalScope = selectedTenantId === 'global';

  return (
    <div className="space-y-6">
      {/* Floating Notification Toast */}
      {notification && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 p-3.5 rounded-2xl border border-border bg-card text-text-primary shadow-dialog flex items-center gap-3 text-xs motion-safe:animate-in motion-safe:slide-in-from-bottom motion-safe:duration-200"
        >
          {notification.type === 'success' ? (
            <CheckCircle2 size={18} className="text-success-text shrink-0" />
          ) : (
            <Info size={18} className="text-info-text shrink-0" />
          )}
          <span className="font-semibold">{notification.message}</span>
        </div>
      )}

      {/* Header and KPIs */}
      <SuperadminFeaturesOverviewHeaderKpis
        platformStates={platformStates}
        overrides={overrides}
        onRefresh={() => void refreshAll()}
        isRefreshing={isRefreshing}
      />

      {loadError && (
        <SuperadminFeaturesOverviewErrorFallback
          error={loadError}
          resetErrorBoundary={() => void refreshAll()}
        />
      )}

      {/* Scope Selector */}
      <SuperadminFeaturesOverviewScopeSelector
        tenantsList={tenantsList}
        selectedTenantId={selectedTenantId}
        selectedBranchId={selectedBranchId}
        selectedTenant={selectedTenant}
        selectedBranch={selectedBranch}
        onSelectTenant={setSelectedTenantId}
        onSelectBranch={setSelectedBranchId}
        onEnableAll={enableAllForCurrentScope}
        onDisableAll={disableAllForCurrentScope}
        onResetAll={resetAllForCurrentScope}
      />

      {/* Category Tabs & Search Bar */}
      <SuperadminFeaturesOverviewCategoryTabs
        categoryFilter={categoryFilter}
        searchQuery={searchQuery}
        viewMode={viewMode}
        totalCount={computedModules.length}
        filteredCount={filteredModules.length}
        onCategoryChange={setCategoryFilter}
        onSearchChange={setSearchQuery}
        onViewModeChange={setViewMode}
      />

      {/* View: Cards Grid or Matrix Table */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredModules.map(({ module: mod, state, effective }) => (
            <SuperadminFeaturesOverviewModuleCard
              key={mod.id}
              module={mod}
              state={state}
              effective={effective}
              isGlobalScope={isGlobalScope}
              onTogglePlatformDefault={handleTogglePlatform}
              onToggleLibraryModule={toggleLibraryModule}
              onResetLibraryModule={resetModuleOverride}
              onOpenOverride={openOverrideModalForModule}
            />
          ))}
        </div>
      ) : (
        <SuperadminFeaturesOverviewMatrixTable
          items={filteredModules}
          isGlobalScope={isGlobalScope}
          onTogglePlatformDefault={handleTogglePlatform}
          onTogglePlanEntitlement={togglePlanEntitlement}
          onToggleLibraryModule={toggleLibraryModule}
          onResetLibraryModule={resetModuleOverride}
          onOpenOverride={openOverrideModalForModule}
        />
      )}

      {/* Modals */}
      {isOverrideModalOpen && targetModule && (
        <SuperadminFeaturesOverviewOverrideModal
          module={targetModule}
          tenants={tenantsList}
          overrides={overrides}
          currentTenantId={selectedTenantId}
          onClose={closeOverrideModal}
          onSave={saveOverride}
          onDelete={handleDeleteOverride}
        />
      )}

      {/* Safe Non-Blocking Confirmation Modal */}
      <SuperadminFeaturesOverviewConfirmModal
        dialogState={dialogState}
        onConfirm={handleConfirmed}
        onCancel={closeConfirm}
      />
    </div>
  );
}