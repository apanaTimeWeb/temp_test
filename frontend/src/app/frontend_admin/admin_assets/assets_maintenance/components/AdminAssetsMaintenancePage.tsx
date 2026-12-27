// RESPONSIBILITY: Main read-only Admin Assets Maintenance page combining KPIs, filters, states, and table.
// FLOW: AdminAssetsMaintenanceMain -> AdminAssetsMaintenancePage -> useAdminAssetsMaintenanceState

'use client';

import AdminAssetsMaintenanceFilters from '@/app/frontend_admin/admin_assets/assets_maintenance/components/AdminAssetsMaintenanceFilters';
import AdminAssetsMaintenanceKpis from '@/app/frontend_admin/admin_assets/assets_maintenance/components/AdminAssetsMaintenanceKpis';
import AdminAssetsMaintenanceTable from '@/app/frontend_admin/admin_assets/assets_maintenance/components/AdminAssetsMaintenanceTable';
import {
  ADMIN_ASSETS_MAINTENANCE_SKELETON_KPIS,
  ADMIN_ASSETS_MAINTENANCE_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_assets/assets_maintenance/constants/admin_assets_maintenance.constants';
import { useAdminAssetsMaintenanceState } from '@/app/frontend_admin/admin_assets/assets_maintenance/hooks/useAdminAssetsMaintenanceState';
import { AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function AdminAssetsMaintenancePage() {
  const t = useTranslations('ADMIN_ASSETS_MAINTENANCE');
  const state = useAdminAssetsMaintenanceState();

  return (
    <div data-testid="admin_assets_maintenance-page" className="space-y-6">
      <header className="flex flex-col gap-2">
        <div
          data-testid="admin_assets_maintenance-readonly-badge"
          className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-text-secondary"
        >
          <ShieldCheck size={14} className="text-primary-text" aria-hidden="true" />
          <span>{t('BADGE_READ_ONLY')}</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          {t('TITLE')}
        </h1>
        <p className="text-sm text-text-secondary">{t('SUBTITLE')}</p>
      </header>

      {state.isError && (
        <div
          role="alert"
          data-testid="admin_assets_maintenance-error-banner"
          className="flex flex-col justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" aria-hidden="true" />
            <span>{t('LOAD_FAILED')}</span>
          </div>
          <button
            type="button"
            onClick={() => void state.refetch()}
            data-testid="admin_assets_maintenance-retry-btn"
            className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:self-auto"
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{t('RETRY')}</span>
          </button>
        </div>
      )}

      {state.isLoading && !state.isError ? (
        <div
          role="status"
          aria-busy="true"
          aria-label={t('LOADING_ARIA')}
          data-testid="admin_assets_maintenance-loading-skeleton"
          className="space-y-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ADMIN_ASSETS_MAINTENANCE_SKELETON_KPIS.map((id) => (
              <div key={id} className="h-28 rounded-2xl border border-border bg-card p-5">
                <div className="h-4 w-28 rounded bg-skeleton-base motion-safe:animate-pulse" />
                <div className="mt-4 h-7 w-24 rounded bg-skeleton-base motion-safe:animate-pulse" />
              </div>
            ))}
          </div>
          <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
            {ADMIN_ASSETS_MAINTENANCE_SKELETON_ROWS.map((id) => (
              <div key={id} className="h-11 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
            ))}
          </div>
        </div>
      ) : (
        <>
          <AdminAssetsMaintenanceKpis kpis={state.kpis} />

          <AdminAssetsMaintenanceFilters
            branchFilter={state.branchFilter}
            onBranchChange={state.setBranchFilter}
            statusFilter={state.statusFilter}
            onStatusChange={state.setStatusFilter}
            priorityFilter={state.priorityFilter}
            onPriorityChange={state.setPriorityFilter}
            typeFilter={state.typeFilter}
            onTypeChange={state.setTypeFilter}
            searchQuery={state.searchQuery}
            onSearchChange={state.setSearchQuery}
            branches={state.availableBranches}
            hasActiveFilters={state.hasActiveFilters}
            onClearFilters={state.resetFilters}
          />

          {!state.isError && (
            <AdminAssetsMaintenanceTable
              items={state.items}
              totalRows={state.totalRows}
              page={state.page}
              pageSize={state.pageSize}
              onPageChange={state.setPage}
              onPageSizeChange={state.setPageSize}
            />
          )}
        </>
      )}
    </div>
  );
}

export default AdminAssetsMaintenancePage;
