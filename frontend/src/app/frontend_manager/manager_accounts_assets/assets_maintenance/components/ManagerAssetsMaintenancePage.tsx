'use client';
// RESPONSIBILITY: Main view composing header, KPIs, toolbar, table, and modals for assets_maintenance.
import { ManagerAssetsMaintenanceAddModal } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceAddModal';
import { ManagerAssetsMaintenanceConfirmModal } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceConfirmModal';
import { ManagerAssetsMaintenanceDeleteDialog } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceDeleteDialog';
import { ManagerAssetsMaintenanceDetailsModal } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceDetailsModal';
import { ManagerAssetsMaintenanceHeader } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceHeader';
import { ManagerAssetsMaintenanceKpis } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceKpis';
import { ManagerAssetsMaintenanceLoadingState } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceLoadingState';
import { ManagerAssetsMaintenanceSectionErrorBoundary } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceSectionErrorBoundary';
import { ManagerAssetsMaintenanceTable } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceTable';
import { ManagerAssetsMaintenanceToolbar } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceToolbar';
import { useManagerAssetsMaintenanceCurrencyFormatter } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/useManagerAssetsMaintenanceAssetMaintenanceCurrencyFormatter';
import { useManagerAssetsMaintenanceData } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/useManagerAssetsMaintenanceData';
import { useManagerAssetsMaintenanceFilters } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/useManagerAssetsMaintenanceFilters';
import type { MaintenanceLogItem, MaintenanceSortField, ManagerAssetsMaintenanceMainProps } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export default function ManagerAssetsMaintenancePage({ view, id }: ManagerAssetsMaintenanceMainProps) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');
  const tErrors = useTranslations('manager.manager_assets_maintenance.errors');
  const formatCurrency = useManagerAssetsMaintenanceCurrencyFormatter();
  const filters = useManagerAssetsMaintenanceFilters();
  const serverFilters = useMemo(
    () => ({
      ...(filters.statusFilter !== 'all' ? { status: filters.statusFilter } : {}),
      ...(filters.priorityFilter !== 'all' ? { priority: filters.priorityFilter } : {}),
      ...(filters.typeFilter !== 'all' ? { maintenanceType: filters.typeFilter } : {}),
      ...(filters.debouncedSearchQuery.trim() ? { search: filters.debouncedSearchQuery.trim() } : {}),
    }),
    [filters.statusFilter, filters.priorityFilter, filters.typeFilter, filters.debouncedSearchQuery],
  );
  const data = useManagerAssetsMaintenanceData(undefined, serverFilters);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [sortField, setSortField] = useState<MaintenanceSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedDetailsItem, setSelectedDetailsItem] = useState<MaintenanceLogItem | null>(null);
  const [pendingStatusTransition, setPendingStatusTransition] = useState<{ logItem: MaintenanceLogItem; nextStatus: string } | null>(null);
  const [pendingDeleteItem, setPendingDeleteItem] = useState<MaintenanceLogItem | null>(null);

  const handleRequestUpdateStatus = (logId: number, currentStatus: string) => {
    const logItem = data.logsList.find((l) => l.id === logId);
    if (!logItem) return;
    setPendingStatusTransition({ logItem, nextStatus: currentStatus === 'pending' ? 'in-progress' : 'completed' });
  };

  const handleConfirmUpdateStatus = async (
    mode?: string,
    options?: { costMinor?: number; autoPostToExpenses?: boolean; isPettyCashRequest?: boolean },
  ) => {
    if (!pendingStatusTransition) return;
    const ok = await data.updateOrderStatus(pendingStatusTransition.logItem, pendingStatusTransition.nextStatus, mode, options);
    if (ok) setPendingStatusTransition(null);
  };

  const handleResetFilters = () => {
    filters.resetFilters();
    setPage(0);
    toast.info(tUi('toast_filters_reset'), { id: 'manager-maintenance-reset-filters' });
  };

  const toggleSort = (field: MaintenanceSortField) => {
    if (sortField === field) {
      if (sortDirection === 'asc') setSortDirection('desc');
      else { setSortField(null); setSortDirection('asc'); }
    } else { setSortField(field); setSortDirection('asc'); }
  };

  const visible = useMemo(() => {
    const q = filters.debouncedSearchQuery.trim().toLowerCase();
    return data.logsList.filter((l) => {
      const matchStatus = filters.statusFilter === 'all' || l.status === filters.statusFilter;
      const matchPriority = filters.priorityFilter === 'all' || l.priority === filters.priorityFilter;
      const matchType = filters.typeFilter === 'all' || l.type === filters.typeFilter;
      const matchQ = !q || l.assetName.toLowerCase().includes(q) || l.issue.toLowerCase().includes(q) || l.vendor.toLowerCase().includes(q);
      return matchStatus && matchPriority && matchType && matchQ;
    });
  }, [data.logsList, filters.statusFilter, filters.priorityFilter, filters.typeFilter, filters.debouncedSearchQuery]);

  const sortedRows = useMemo(() => {
    if (!sortField) return visible;
    return [...visible].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      const cmp = typeof aVal === 'number' && typeof bVal === 'number'
        ? aVal - bVal
        : String(aVal ?? '').localeCompare(String(bVal ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [visible, sortField, sortDirection]);

  const totalCost = data.kpis ? Number(data.kpis.completedCostMinor) || 0 : data.logsList.filter((l) => l.status === 'completed').reduce((s, l) => s + l.cost, 0);
  const completedCount = data.kpis ? data.kpis.completedCount : data.logsList.filter((l) => l.status === 'completed').length;
  const inProgressCount = data.kpis ? data.kpis.inProgressCount : data.logsList.filter((l) => l.status === 'in-progress').length;
  const pendingCount = data.kpis ? data.kpis.pendingCount : data.logsList.filter((l) => l.status === 'pending').length;
  const totalOrdersCount = data.kpis ? data.kpis.totalLogs : data.logsList.length;
  const denom = totalOrdersCount || 1;
  const completedPct = Math.round((completedCount / denom) * 100);
  const inProgressPct = Math.round((inProgressCount / denom) * 100);
  const pendingPct = totalOrdersCount ? Math.max(0, 100 - completedPct - inProgressPct) : 0;
  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginated = sortedRows.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);

  if (data.isPending && data.logsList.length === 0) return <ManagerAssetsMaintenanceLoadingState />;

  return (
    <div className="space-y-6" data-route-view={view} data-route-id={id}>
      {data.error && (
        <div role="alert" className="rounded-2xl border border-danger bg-danger-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-semibold text-danger-text">{data.error}</span>
          <button type="button" onClick={() => void data.refetchLogs()} className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-lg border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer">
            {tErrors('RETRY')}
          </button>
        </div>
      )}

      <ManagerAssetsMaintenanceHeader
        isRefreshing={data.isFetching}
        isExportingCsv={data.isExportingCsv}
        onPrint={() => window.print()}
        onRefresh={() => void data.refetchLogs()}
        onExportServerCsv={() => void data.exportServerCsv()}
        onOpenAdd={() => setIsAddModalOpen(true)}
      />

      <ManagerAssetsMaintenanceSectionErrorBoundary sectionName="kpis" title={tErrors('SECTION_ERROR')} retryLabel={tErrors('RETRY')}>
        <ManagerAssetsMaintenanceKpis
          totalLogs={totalOrdersCount}
          pendingCount={pendingCount}
          inProgressCount={inProgressCount}
          completedCount={completedCount}
          totalCostFormatted={formatCurrency(totalCost)}
          completedPct={completedPct}
          inProgressPct={inProgressPct}
          pendingPct={pendingPct}
          isError={Boolean(data.error)}
          labels={{ pending: tUi('pending'), inProgress: tUi('in_progress'), completed: tUi('completed') }}
        />
      </ManagerAssetsMaintenanceSectionErrorBoundary>

      {data.isListTruncated && (
        <div role="status" className="rounded-xl border border-warning bg-warning-bg px-4 py-2.5 text-xs font-semibold text-warning-text">
          {tUi('truncated_list_notice', { shown: data.logsList.length, total: data.totalServerCount })}
        </div>
      )}

      <ManagerAssetsMaintenanceSectionErrorBoundary sectionName="toolbar" title={tErrors('SECTION_ERROR')} retryLabel={tErrors('RETRY')}>
        <ManagerAssetsMaintenanceToolbar
          statusFilter={filters.statusFilter}
          onStatusChange={(s) => { filters.setStatusFilter(s); setPage(0); }}
          searchQuery={filters.searchQuery}
          onSearchChange={(q) => { filters.setSearchQuery(q); setPage(0); }}
          priorityFilter={filters.priorityFilter}
          onPriorityChange={(p) => { filters.setPriorityFilter(p); setPage(0); }}
          typeFilter={filters.typeFilter}
          onTypeChange={(t) => { filters.setTypeFilter(t); setPage(0); }}
          counts={{ all: totalOrdersCount, pending: pendingCount, inProgress: inProgressCount, completed: completedCount }}
          isCapped={data.isListTruncated && !data.kpis}
          onResetFilters={handleResetFilters}
        />
      </ManagerAssetsMaintenanceSectionErrorBoundary>

      <ManagerAssetsMaintenanceSectionErrorBoundary sectionName="table" title={tErrors('SECTION_ERROR')} retryLabel={tErrors('RETRY')}>
        <ManagerAssetsMaintenanceTable
          paginated={paginated}
          totalRows={totalRows}
          filteredCount={visible.length}
          searchQuery={filters.searchQuery}
          sortField={sortField}
          sortDirection={sortDirection}
          onToggleSort={toggleSort}
          formatCurrency={formatCurrency}
          onUpdateStatus={handleRequestUpdateStatus}
          onViewDetails={(item) => setSelectedDetailsItem(item)}
          onDeleteLog={(itemId) => {
            const item = data.logsList.find((l) => l.id === itemId);
            if (item) setPendingDeleteItem(item);
          }}
          page={page}
          pageSize={pageSize}
          pageCount={pageCount}
          onPageChange={setPage}
          onPageSizeChange={(newSize) => { setPageSize(newSize); setPage(0); }}
        />
      </ManagerAssetsMaintenanceSectionErrorBoundary>

      <ManagerAssetsMaintenanceAddModal isOpen={isAddModalOpen} isCreating={data.isCreating} onClose={() => setIsAddModalOpen(false)} onAddOrder={(log) => data.createOrder(log)} />
      <ManagerAssetsMaintenanceConfirmModal isOpen={Boolean(pendingStatusTransition)} logItem={pendingStatusTransition?.logItem ?? null} nextStatus={pendingStatusTransition?.nextStatus ?? null} isSubmitting={data.isUpdatingStatus} onConfirm={(mode, options) => void handleConfirmUpdateStatus(mode, options)} onCancel={() => { if (!data.isUpdatingStatus) setPendingStatusTransition(null); }} />
      <ManagerAssetsMaintenanceDetailsModal isOpen={Boolean(selectedDetailsItem)} logItem={selectedDetailsItem} formatCurrency={formatCurrency} onClose={() => setSelectedDetailsItem(null)} onAdvanceStatus={handleRequestUpdateStatus} />
      <ManagerAssetsMaintenanceDeleteDialog pendingDeleteItem={pendingDeleteItem} isDeleting={data.isDeleting} onCancel={() => { if (!data.isDeleting) setPendingDeleteItem(null); }} onConfirmDelete={async (itemId) => { const ok = await data.deleteOrder(itemId); if (ok) setPendingDeleteItem(null); }} />
    </div>
  );
}
