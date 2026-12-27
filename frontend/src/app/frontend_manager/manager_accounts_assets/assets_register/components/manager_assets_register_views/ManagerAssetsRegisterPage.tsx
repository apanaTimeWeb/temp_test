'use client';
// RESPONSIBILITY: Main orchestrator view for assets_register composing header, KPIs, toolbar, table, and dialogs.
// DATA FLOW: useManagerAssetsRegisterData + useManagerAssetsRegisterFilters -> isolated sections + guarded dialogs.

import { ManagerAssetsRegisterLoadingState } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/ManagerAssetsRegisterLoadingState';
import { ManagerAssetsRegisterAddModal } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_dialogs/ManagerAssetsRegisterAddModal';
import { ManagerAssetsRegisterConfirmModal } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_dialogs/ManagerAssetsRegisterConfirmModal';
import { ManagerAssetsRegisterDeleteDialog } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_dialogs/ManagerAssetsRegisterDeleteDialog';
import { ManagerAssetsRegisterDetailsModal } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_dialogs/ManagerAssetsRegisterDetailsModal';
import { ManagerAssetsRegisterEditModal } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_dialogs/ManagerAssetsRegisterEditModal';
import { ManagerAssetsRegisterHeader } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_views/ManagerAssetsRegisterHeader';
import { ManagerAssetsRegisterKpis } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_views/ManagerAssetsRegisterKpis';
import { ManagerAssetsRegisterSectionErrorBoundary } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_views/ManagerAssetsRegisterSectionErrorBoundary';
import { ManagerAssetsRegisterTable } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_views/ManagerAssetsRegisterTable';
import { ManagerAssetsRegisterToolbar } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_views/ManagerAssetsRegisterToolbar';
import { MANAGER_ASSETS_REGISTER_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/assets_register/constants/ManagerAssetsRegisterConstants';
import { useManagerAssetsCurrencyFormatter } from '@/app/frontend_manager/manager_accounts_assets/assets_register/hooks/ManagerAssetsRegisterFormattingHook';
import { useManagerAssetsRegisterData } from '@/app/frontend_manager/manager_accounts_assets/assets_register/hooks/useManagerAssetsRegisterData';
import { useManagerAssetsRegisterDebounce } from '@/app/frontend_manager/manager_accounts_assets/assets_register/hooks/useManagerAssetsRegisterDebounce';
import { useManagerAssetsRegisterFilters } from '@/app/frontend_manager/manager_accounts_assets/assets_register/hooks/useManagerAssetsRegisterFilters';
import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import type { ManagerAssetsRegisterMainProps } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterMainTypes';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

export default function ManagerAssetsRegisterPage({ view, id }: ManagerAssetsRegisterMainProps) {
  const tUi = useTranslations('manager.manager_assets_register.ui');
  const tErrors = useTranslations('manager.manager_assets_register.errors');
  const formatManagerAssetsCurrency = useManagerAssetsCurrencyFormatter();
  const filters = useManagerAssetsRegisterFilters();
  const debouncedSearch = useManagerAssetsRegisterDebounce(
    filters.searchQuery,
    MANAGER_ASSETS_REGISTER_LIMITS.DEBOUNCE_MS,
  );
  const serverFilters = useMemo(
    () => ({
      ...(filters.statusFilter !== 'all' ? { status: filters.statusFilter } : {}),
      ...(filters.catFilter !== 'all' ? { category: filters.catFilter } : {}),
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
    }),
    [filters.statusFilter, filters.catFilter, debouncedSearch],
  );
  const {
    assets,
    kpis,
    isListTruncated,
    totalServerCount,
    isLoading,
    isError,
    error,
    refetch,
    confirmAddAsset,
    toggleAssetStatus,
    updateAssetDetails,
    removeAsset,
    exportServerCsv,
    isCreating,
    isUpdatingStatus,
    isEditing,
    isDeleting,
    isExportingCsv,
  } = useManagerAssetsRegisterData(undefined, serverFilters);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [pendingNewAsset, setPendingNewAsset] = useState<ManagerAssetsRegisterAsset | null>(null);
  const [selectedDetailsAsset, setSelectedDetailsAsset] = useState<ManagerAssetsRegisterAsset | null>(null);
  const [editingAsset, setEditingAsset] = useState<ManagerAssetsRegisterAsset | null>(null);
  const [pendingDeleteAsset, setPendingDeleteAsset] = useState<ManagerAssetsRegisterAsset | null>(null);
  const [knownCategories, setKnownCategories] = useState<string[]>([]);

  useEffect(() => {
    setKnownCategories((prev) => {
      const next = Array.from(new Set([...prev, ...assets.map((a) => a.category).filter(Boolean)]));
      return next.length === prev.length && next.every((v, i) => v === prev[i]) ? prev : next;
    });
  }, [assets]);

  const categories = knownCategories;

  const categoryLabel = (category: string) => {
    const map: Record<string, string> = {
      AC_HVAC: tUi('category_ac_hvac'),
      INVERTER_POWER: tUi('category_inverter_power'),
      FURNITURE: tUi('category_furniture'),
      WATER_PURIFIER: tUi('category_water_purifier'),
      CCTV_SECURITY: tUi('category_cctv_security'),
      NETWORK_HARDWARE: tUi('category_network_hardware'),
      ELECTRONICS: tUi('category_electronics'),
      OTHER: tUi('category_other'),
      Appliance: tUi('category_appliance'),
      Security: tUi('category_security'),
      Furniture: tUi('category_furniture'),
      Electronics: tUi('category_electronics'),
    };
    return map[category] ?? category;
  };

  const statusLabel = (status: ManagerAssetsRegisterAsset['status']) => {
    const map: Record<ManagerAssetsRegisterAsset['status'], string> = {
      active: tUi('status_active'),
      maintenance: tUi('status_maintenance'),
      disposed: tUi('status_disposed'),
    };
    return map[status] ?? status;
  };

  const handleConfirmAddAsset = async () => {
    if (!pendingNewAsset) return;
    const ok = await confirmAddAsset(pendingNewAsset);
    if (ok) {
      setPendingNewAsset(null);
      setIsAddModalOpen(false);
    }
  };

  const handleToggleAssetStatus = async (targetAsset: ManagerAssetsRegisterAsset) => {
    const nextStatus = await toggleAssetStatus(targetAsset);
    if (nextStatus && selectedDetailsAsset && selectedDetailsAsset.id === targetAsset.id) {
      setSelectedDetailsAsset({ ...selectedDetailsAsset, status: nextStatus });
    }
  };

  const handleResetFilters = () => {
    filters.resetFilters();
    toast.info(tUi('toast_filters_reset'), { id: 'manager-assets-reset-filters' });
  };

  const visible = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return assets.filter((a) => {
      const matchStatus = filters.statusFilter === 'all' || a.status === filters.statusFilter;
      const matchCat = filters.catFilter === 'all' || a.category === filters.catFilter;
      const matchQ =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        (a.assetCode ?? '').toLowerCase().includes(q) ||
        (a.serialNumber ?? '').toLowerCase().includes(q) ||
        (a.vendorName ?? '').toLowerCase().includes(q);
      return matchStatus && matchCat && matchQ;
    });
  }, [assets, filters.statusFilter, filters.catFilter, debouncedSearch]);

  const sortedRows = useMemo(() => {
    if (!filters.sortField) return visible;
    const field = filters.sortField;
    return [...visible].sort((a, b) => {
      const aVal = a[field];
      const bVal = b[field];
      const cmp =
        typeof aVal === 'number' && typeof bVal === 'number'
          ? aVal - bVal
          : String(aVal ?? '').localeCompare(String(bVal ?? ''), undefined, {
              numeric: true,
              sensitivity: 'base',
            });
      return filters.sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [visible, filters.sortField, filters.sortDirection]);

  const handleExportCsv = () => {
    const statusMap: Record<string, string> = {
      active: 'OPERATIONAL',
      maintenance: 'UNDER_REPAIR',
      disposed: 'DISPOSED',
    };
    void exportServerCsv({
      ...(filters.statusFilter !== 'all' ? { status: statusMap[filters.statusFilter] ?? filters.statusFilter } : {}),
      ...(filters.catFilter !== 'all' ? { category: filters.catFilter } : {}),
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
    });
  };

  const totalBookValue = assets
    .filter((a) => a.status !== 'disposed')
    .reduce((s, a) => s + a.currentValue, 0);
  const activeCount = assets.filter((a) => a.status === 'active').length;
  const maintenanceCount = assets.filter((a) => a.status === 'maintenance').length;
  const disposedCount = assets.filter((a) => a.status === 'disposed').length;
  const kpiTotalAssets = kpis ? kpis.totalAssets : assets.length;
  const kpiActiveCount = kpis ? kpis.operationalCount : activeCount;
  const kpiMaintenanceCount = kpis ? kpis.maintenanceRequiredCount + kpis.underRepairCount : maintenanceCount;
  const kpiDisposedCount = kpis ? kpis.disposedCount : disposedCount;
  const parsedKpiBookValue = kpis ? Number(kpis.totalBookValueMinor) : Number.NaN;
  const kpiBookValue = Number.isFinite(parsedKpiBookValue) ? parsedKpiBookValue : totalBookValue;
  const totalCount = kpiTotalAssets || 1;
  const activePct = Math.round((kpiActiveCount / totalCount) * 100);
  const maintenancePct = Math.round((kpiMaintenanceCount / totalCount) * 100);
  const disposedPct = kpiTotalAssets ? Math.max(0, 100 - activePct - maintenancePct) : 0;
  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / filters.pageSize));
  const effectivePage = Math.min(filters.page, pageCount - 1);
  const paginated = sortedRows.slice(
    effectivePage * filters.pageSize,
    (effectivePage + 1) * filters.pageSize,
  );

  if (isLoading && assets.length === 0) {
    return <ManagerAssetsRegisterLoadingState />;
  }

  return (
    <div className="space-y-6" data-route-view={view} data-route-id={id}>
      {isError && (
        <div
          role="alert"
          className="rounded-2xl border border-danger bg-danger-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <span className="text-xs font-semibold text-danger-text">
            {error ?? tErrors('GENERIC_BODY')}
          </span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="min-h-11 px-3 py-1.5 rounded-lg border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
          >
            {tErrors('RETRY')}
          </button>
        </div>
      )}

      <ManagerAssetsRegisterHeader
        onPrint={() => window.print()}
        onExportCsv={handleExportCsv}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        isExportingCsv={isExportingCsv}
      />

      <ManagerAssetsRegisterSectionErrorBoundary sectionName="kpis" fallbackTitle={tErrors('SECTION_FAILED')} retryLabel={tErrors('RETRY')}>
        <ManagerAssetsRegisterKpis
          totalAssets={kpiTotalAssets} activeCount={kpiActiveCount} maintenanceCount={kpiMaintenanceCount}
          totalBookValueFormatted={formatManagerAssetsCurrency(kpiBookValue)}
          activePct={activePct} maintenancePct={maintenancePct} disposedPct={disposedPct}
          isError={isError}
        />
      </ManagerAssetsRegisterSectionErrorBoundary>

      {isListTruncated && (
        <div role="status" className="rounded-xl border border-warning bg-warning-bg px-4 py-2.5 text-xs font-semibold text-warning-text">
          {tUi('truncated_list_notice', { shown: assets.length, total: totalServerCount })}
        </div>
      )}

      <ManagerAssetsRegisterSectionErrorBoundary sectionName="toolbar" fallbackTitle={tErrors('SECTION_FAILED')} retryLabel={tErrors('RETRY')}>
        <ManagerAssetsRegisterToolbar
          statusFilter={filters.statusFilter} onStatusChange={filters.setStatusFilter}
          categoryFilter={filters.catFilter} onCategoryChange={filters.setCatFilter}
          searchQuery={filters.searchQuery} onSearchChange={filters.setSearchQuery}
          categories={categories} categoryLabel={categoryLabel}
          counts={{ all: kpiTotalAssets, active: kpiActiveCount, maintenance: kpiMaintenanceCount, disposed: kpiDisposedCount }}
          isCapped={isListTruncated && !kpis}
          onResetFilters={handleResetFilters}
        />
      </ManagerAssetsRegisterSectionErrorBoundary>

      <ManagerAssetsRegisterSectionErrorBoundary sectionName="table" fallbackTitle={tErrors('SECTION_FAILED')} retryLabel={tErrors('RETRY')}>
        <ManagerAssetsRegisterTable
          paginated={paginated}
          totalRows={totalRows}
          filteredCount={visible.length}
          searchQuery={debouncedSearch}
          sortField={filters.sortField}
          sortDirection={filters.sortDirection}
          onToggleSort={filters.toggleSort}
          formatCurrency={formatManagerAssetsCurrency}
          categoryLabel={categoryLabel}
          statusLabel={statusLabel}
          onViewDetails={(asset) => setSelectedDetailsAsset(asset)}
          onEditAsset={(asset) => setEditingAsset(asset)}
          onToggleStatus={(asset) => void handleToggleAssetStatus(asset)}
          onDeleteAsset={(assetId) => {
            const item = assets.find((a) => a.id === assetId);
            if (item) setPendingDeleteAsset(item);
          }}
          isBusy={isUpdatingStatus || isDeleting}
          page={filters.page}
          pageSize={filters.pageSize}
          pageCount={pageCount}
          onPageChange={filters.setPage}
          onPageSizeChange={filters.setPageSize}
        />
      </ManagerAssetsRegisterSectionErrorBoundary>

      <ManagerAssetsRegisterAddModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddAsset={(newAsset) => setPendingNewAsset(newAsset)}
      />

      <ManagerAssetsRegisterConfirmModal
        isOpen={Boolean(pendingNewAsset)}
        assetData={pendingNewAsset}
        isPending={isCreating}
        onConfirm={() => void handleConfirmAddAsset()}
        onCancel={() => setPendingNewAsset(null)}
      />

      <ManagerAssetsRegisterDetailsModal
        isOpen={Boolean(selectedDetailsAsset)}
        asset={selectedDetailsAsset}
        formatCurrency={formatManagerAssetsCurrency}
        categoryLabel={categoryLabel}
        statusLabel={statusLabel}
        onClose={() => setSelectedDetailsAsset(null)}
        onEditAsset={(asset) => setEditingAsset(asset)}
        onScheduleMaintenance={(asset) => void handleToggleAssetStatus(asset)}
      />

      <ManagerAssetsRegisterEditModal
        asset={editingAsset}
        isSaving={isEditing}
        categoryLabel={categoryLabel}
        onClose={() => setEditingAsset(null)}
        onSave={async (target, patch) => {
          const updated = await updateAssetDetails(target, patch);
          if (updated && selectedDetailsAsset?.id === target.id) {
            setSelectedDetailsAsset(updated);
          }
          return Boolean(updated);
        }}
      />

      <ManagerAssetsRegisterDeleteDialog
        pendingDeleteAsset={pendingDeleteAsset}
        isDeleting={isDeleting}
        onCancel={() => setPendingDeleteAsset(null)}
        onConfirmDelete={async (assetId) => {
          const ok = await removeAsset(assetId);
          if (ok) setPendingDeleteAsset(null);
        }}
      />
    </div>
  );
}
