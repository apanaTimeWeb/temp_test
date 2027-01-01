// components/AdminAssetsRegisterPage.tsx
'use client';

import AdminAssetsRegisterAddModal from '@/app/frontend_admin/admin_assets/assets_register/components/AdminAssetsRegisterAddModal';
import AdminAssetsRegisterAmcModal from '@/app/frontend_admin/admin_assets/assets_register/components/AdminAssetsRegisterAmcModal';
import { AdminAssetsRegisterDeleteDialog } from '@/app/frontend_admin/admin_assets/assets_register/components/AdminAssetsRegisterDeleteDialog';
import AdminAssetsRegisterDetailModal from '@/app/frontend_admin/admin_assets/assets_register/components/AdminAssetsRegisterDetailModal';
import AdminAssetsRegisterEditModal from '@/app/frontend_admin/admin_assets/assets_register/components/AdminAssetsRegisterEditModal';
import AdminAssetsRegisterKpis from '@/app/frontend_admin/admin_assets/assets_register/components/AdminAssetsRegisterKpis';
import AdminAssetsRegisterTable from '@/app/frontend_admin/admin_assets/assets_register/components/AdminAssetsRegisterTable';
import { ADMIN_ASSET_CATEGORIES } from '@/app/frontend_admin/admin_assets/assets_register/constants/admin_assets_register.constants';
import { useAdminAssetsRegisterMutations } from '@/app/frontend_admin/admin_assets/assets_register/hooks/useAdminAssetsRegisterMutations';
import { useAdminAssetsRegisterState } from '@/app/frontend_admin/admin_assets/assets_register/hooks/useAdminAssetsRegisterState';
import type { AdminAssetRecord } from '@/app/frontend_admin/admin_assets/assets_register/types/AdminAssetsRegisterTypes';
import {
  exportAdminAssetsCsv,
  exportAdminAssetsExcel,
} from '@/app/frontend_admin/admin_assets/assets_register/utils/adminAssetsRegisterSpreadsheet';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { AlertTriangle, Building, FileSpreadsheet, PlusCircle, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

export function AdminAssetsRegisterPage() {
  const t = useTranslations('ADMIN_ASSETS_REGISTER');

  const {
    records, kpis, isLoading, isError, errorMessage, refetch, filteredRecords,
    tabFilter, setTabFilter, branchFilter, setBranchFilter, categoryFilter, setCategoryFilter,
    searchQuery, setSearchQuery, availableBranches, isAddModalOpen, setIsAddModalOpen, activeAmcAsset, setActiveAmcAsset,
  } = useAdminAssetsRegisterState();

  const [activeDetailAsset, setActiveDetailAsset] = useState<AdminAssetRecord | null>(null);
  const [activeEditAsset, setActiveEditAsset] = useState<AdminAssetRecord | null>(null);
  const [confirmDeleteAsset, setConfirmDeleteAsset] = useState<AdminAssetRecord | null>(null);
  const { isSubmitting, handleCreateAsset, handleUpdateAmc, handleUpdateAsset, handleDeleteAsset } = useAdminAssetsRegisterMutations();
  const { branches, selectedBranchId, selectedBranch, isAllBranches } = useAdminBranch();

  useEffect(() => {
    if (isAllBranches || !selectedBranch) {
      setBranchFilter('ALL');
    } else {
      const matched = availableBranches.find(
        (b) => b.id.toLowerCase() === selectedBranchId.toLowerCase(),
      );
      setBranchFilter(matched ? matched.id : selectedBranchId);
    }
  }, [selectedBranchId, selectedBranch, isAllBranches, availableBranches, setBranchFilter]);

  const needsServiceCount = records.filter(
    (r) => r.status === 'MAINTENANCE_REQUIRED' || r.status === 'UNDER_REPAIR'
  ).length;

  const handleResetFilters = () => {
    setTabFilter('ALL');
    setBranchFilter('ALL');
    setCategoryFilter('ALL');
    setSearchQuery('');
  };

  return (
    <div className="space-y-6">
      {isError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage || t('LOAD_FAILED')}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('RETRY')}</span>
          </button>
        </div>
      )}

      {isLoading && records.length === 0 && (
        <div role="status" aria-label={t('LOADING_ARIA')} className="h-24 w-full rounded-xl border border-border bg-card motion-safe:animate-pulse" />
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-text-secondary">
            <Building className="h-3.5 w-3.5 text-primary-text" aria-hidden="true" />
            <span>{t('BADGE_TRACKING')}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('TITLE')}</h1>
          <p className="text-sm text-text-secondary">{t('SUBTITLE')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            disabled={isLoading || isError || filteredRecords.length === 0}
            onClick={() => exportAdminAssetsCsv(filteredRecords, t('EXPORT_CSV_SUCCESS', { count: filteredRecords.length }))}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-xs sm:text-sm font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card disabled:opacity-50 disabled:cursor-not-allowed"
            title={t('ACTIONS.EXPORT_CSV_TITLE')}
          >
            <FileSpreadsheet className="h-4 w-4 text-success-text" aria-hidden="true" />
            <span>{t('ACTIONS.EXPORT_CSV')}</span>
          </button>
          <button
            type="button"
            disabled={isLoading || isError || filteredRecords.length === 0}
            onClick={() => exportAdminAssetsExcel(filteredRecords, 'INR', 'en-IN', t('EXPORT_EXCEL_SUCCESS', { count: filteredRecords.length }))}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-xs sm:text-sm font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card disabled:opacity-50 disabled:cursor-not-allowed"
            title={t('ACTIONS.EXPORT_EXCEL_TITLE')}
          >
            <FileSpreadsheet className="h-4 w-4 text-info-text" aria-hidden="true" />
            <span>{t('ACTIONS.EXPORT_EXCEL')}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs sm:text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>{t('ACTIONS.ADD_ASSET')}</span>
          </button>
        </div>
      </div>

      <AdminAssetsRegisterKpis records={records} kpis={kpis} />

      <div className="space-y-3">
        <div role="tablist" aria-label={t('TITLE')} className="flex border-b border-border overflow-x-auto gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={tabFilter === 'ALL'}
            onClick={() => setTabFilter('ALL')}
            className={`min-h-11 whitespace-nowrap pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
              tabFilter === 'ALL' ? 'border-primary text-primary-text font-semibold' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('TABS.ALL')} ({records.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tabFilter === 'ACTIVE_AMC'}
            onClick={() => setTabFilter('ACTIVE_AMC')}
            className={`min-h-11 whitespace-nowrap pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
              tabFilter === 'ACTIVE_AMC' ? 'border-primary text-primary-text font-semibold' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('TABS.ACTIVE_AMC')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tabFilter === 'NEEDS_SERVICE'}
            onClick={() => setTabFilter('NEEDS_SERVICE')}
            className={`min-h-11 whitespace-nowrap pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
              tabFilter === 'NEEDS_SERVICE' ? 'border-primary text-primary-text font-semibold' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <span>{t('TABS.NEEDS_SERVICE')}</span>
            {needsServiceCount > 0 && (
              <span className="ms-1.5 rounded-full bg-danger-bg px-2 py-0.5 text-xs font-bold text-danger-text">
                {needsServiceCount}
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tabFilter === 'WARRANTY_ALERT'}
            onClick={() => setTabFilter('WARRANTY_ALERT')}
            className={`min-h-11 whitespace-nowrap pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
              tabFilter === 'WARRANTY_ALERT' ? 'border-primary text-primary-text font-semibold' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('TABS.WARRANTY_ALERT')}
          </button>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" aria-hidden="true" />
              <input
                id="admin-assets-search-input"
                name="search"
                maxLength={100}
                type="text"
                aria-label={t('FILTERS.SEARCH_PLACEHOLDER')}
                placeholder={t('FILTERS.SEARCH_PLACEHOLDER')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-h-11 w-full rounded-md border border-border bg-input ps-9 pe-3 py-1.5 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>

            <div className="relative min-w-44">
              <select
                id="admin-assets-category-filter"
                name="category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label={t('FILTERS.ALL_CATEGORIES')}
                className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-xs sm:text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="ALL">{t('FILTERS.ALL_CATEGORIES')}</option>
                {ADMIN_ASSET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{t(`CATEGORIES.${cat}`)}</option>
                ))}
              </select>
            </div>
          </div>

          {(branchFilter !== 'ALL' || categoryFilter !== 'ALL' || tabFilter !== 'ALL' || searchQuery.trim()) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring self-start sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('FILTERS.CLEAR_FILTERS')}</span>
            </button>
          )}
        </div>
      </div>

      {!isError && (
        <AdminAssetsRegisterTable
          records={filteredRecords}
          onManageAmc={(asset) => setActiveAmcAsset(asset)}
          onViewDetail={(asset) => setActiveDetailAsset(asset)}
          onResetFilters={handleResetFilters}
        />
      )}

      <AdminAssetsRegisterDetailModal
        asset={activeDetailAsset}
        isOpen={activeDetailAsset !== null}
        onClose={() => setActiveDetailAsset(null)}
        onManageAmc={(asset) => { setActiveDetailAsset(null); setActiveAmcAsset(asset); }}
        onEdit={(asset) => { setActiveDetailAsset(null); setActiveEditAsset(asset); }}
        onDelete={(asset) => { setActiveDetailAsset(null); setConfirmDeleteAsset(asset); }}
      />

      <AdminAssetsRegisterEditModal
        asset={activeEditAsset}
        isOpen={activeEditAsset !== null}
        isSubmitting={isSubmitting}
        onClose={() => setActiveEditAsset(null)}
        onSubmit={handleUpdateAsset}
      />

      {confirmDeleteAsset && (
        <AdminAssetsRegisterDeleteDialog
          assetCode={confirmDeleteAsset.assetCode}
          assetName={confirmDeleteAsset.name}
          isSubmitting={isSubmitting}
          onCancel={() => setConfirmDeleteAsset(null)}
          onConfirm={() => { const id = confirmDeleteAsset.id; setConfirmDeleteAsset(null); void handleDeleteAsset(id); }}
        />
      )}

      <AdminAssetsRegisterAddModal
        isOpen={isAddModalOpen}
        isSubmitting={isSubmitting}
        branches={branches && branches.length > 0 ? branches.map((b) => ({ id: b.id, name: b.name })) : availableBranches}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleCreateAsset}
      />

      <AdminAssetsRegisterAmcModal
        asset={activeAmcAsset}
        isOpen={activeAmcAsset !== null}
        isSubmitting={isSubmitting}
        onClose={() => setActiveAmcAsset(null)}
        onSubmit={handleUpdateAmc}
      />
    </div>
  );
}

export default AdminAssetsRegisterPage;
