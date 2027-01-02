'use client';
// RESPONSIBILITY: Main view composing time horizon, KPIs, toolbar, table, and modals for accounts_seat_gap_report.
import { ManagerAccountsSeatGapReportLoadingState } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/ManagerAccountsSeatGapReportLoadingState';
import { ManagerAccountsSeatGapReportDetailsModal } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportDetailsModal';
import { ManagerAccountsSeatGapReportHeader } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportHeader';
import { ManagerAccountsSeatGapReportKpis } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportKpis';
import { ManagerAccountsSeatGapReportRetargetModal } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportRetargetModal';
import { ManagerAccountsSeatGapReportSectionErrorBoundary } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportSectionErrorBoundary';
import { ManagerAccountsSeatGapReportTable } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportTable';
import { ManagerAccountsSeatGapReportTimeHorizonBar } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportTimeHorizonBar';
import { ManagerAccountsSeatGapReportToolbar } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportToolbar';
import { useManagerSeatGapReportCurrencyFormatter } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/hooks/ManagerAccountsSeatGapReportFormattingHook';
import { useManagerSeatGapReportData } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/hooks/useManagerAccountsSeatGapReportData';
import { useManagerAccountsSeatGapReportFilters } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/hooks/useManagerAccountsSeatGapReportFilters';
import type { GapRow, GapSortField } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import type { ManagerAccountsSeatGapReportMainProps } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportMainTypes';
import {
  filterGapRowsByTimeHorizon,
  matchesShiftBucket,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportHelpers';
import { MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/config/manager_accounts_seat_gap_report.url_config';
import { splitIndividualFilterTokens } from '@/components/ui/select/MultiSelectDropdown';
import { useScopedShiftNames } from '@/lib/useScopedShiftNames';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export default function ManagerAccountsSeatGapReportPage({ view, id }: ManagerAccountsSeatGapReportMainProps) {
  const tUi = useTranslations('manager.manager_seat_gap_report.ui');
  const tErrors = useTranslations('manager.manager_seat_gap_report.errors');
  const locale = useLocale();
  const formatCurrency = useManagerSeatGapReportCurrencyFormatter();
  const data = useManagerSeatGapReportData();
  const apiShiftNames = useScopedShiftNames(MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.SHIFTS, 'manager_seat_gap', 'manager');
  const filters = useManagerAccountsSeatGapReportFilters();

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [sortField, setSortField] = useState<GapSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [selectedSeat, setSelectedSeat] = useState<GapRow | null>(null);
  const [retargetSeat, setRetargetSeat] = useState<GapRow | null>(null);

  const floors = useMemo(() => [...new Set(data.gapList.map((r) => r.floor).filter(Boolean))], [data.gapList]);

  const handleToggleSeatStatus = async (seat: GapRow) => {
    const nextStatus = seat.status === 'vacant' ? 'maintenance' : 'vacant';
    const ok = await data.updateSeatStatus(seat, nextStatus);
    const sameSeat = (a: GapRow, b: GapRow) => (a.id && b.id ? a.id === b.id : a.seatNo === b.seatNo);
    if (ok && selectedSeat && sameSeat(selectedSeat, seat)) {
      setSelectedSeat({ ...selectedSeat, status: nextStatus });
    }
  };

  const handleResetFilters = () => {
    filters.resetFilters();
    setPage(0);
    toast.info(tUi('toast_filters_reset'), { id: 'manager-seat-gap-reset-filters' });
  };

  const timeFiltered = useMemo(
    () => filterGapRowsByTimeHorizon(data.gapList, filters.timeHorizon, filters.customStartDate, filters.customEndDate),
    [data.gapList, filters.timeHorizon, filters.customStartDate, filters.customEndDate],
  );

  const visible = useMemo(() => {
    const q = filters.debouncedSearchQuery.trim().toLowerCase();
    return timeFiltered.filter((r) => {
      const matchShift = filters.shiftFilter === 'all' || splitIndividualFilterTokens([r.shift]).some((t) => t.toLowerCase() === filters.shiftFilter.toLowerCase()) || matchesShiftBucket(r.shift, filters.shiftFilter);
      const matchStatus = filters.statusFilter === 'all' || r.status === filters.statusFilter;
      const matchFloor = filters.floorFilter === 'all' || r.floor === filters.floorFilter;
      const matchQ = !q || r.seatNo.toLowerCase().includes(q) || r.floor.toLowerCase().includes(q) || r.shift.toLowerCase().includes(q);
      return matchShift && matchStatus && matchFloor && matchQ;
    });
  }, [timeFiltered, filters.shiftFilter, filters.statusFilter, filters.floorFilter, filters.debouncedSearchQuery]);

  const toggleSort = (field: GapSortField) => {
    setPage(0);
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDirection('asc'); }
  };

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

  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginated = sortedRows.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);
  const startItem = totalRows === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, totalRows);

  const shiftOptions = useMemo(() => {
    const names = Array.from(new Set([
      ...apiShiftNames,
      ...splitIndividualFilterTokens(data.gapList.map((r) => r.shift)),
    ])).sort((a, b) => a.localeCompare(b));
    return [
      { id: 'all', label: tUi('all_shifts'), count: data.gapList.length },
      ...names.map((name) => ({
        id: name,
        label: name,
        count: data.gapList.filter((r) => splitIndividualFilterTokens([r.shift]).some((t) => t.toLowerCase() === name.toLowerCase())).length,
      })),
    ];
  }, [apiShiftNames, data.gapList, tUi]);

  const vacantRows = visible.filter((r) => r.status === 'vacant');
  const totalLoss = vacantRows.reduce((s, r) => s + r.revenueLoss, 0);
  const avgGapDays = vacantRows.length ? Math.round(vacantRows.reduce((s, r) => s + r.gapDays, 0) / vacantRows.length) : 0;
  const maintenanceCount = visible.filter((r) => r.status === 'maintenance').length;
  const unassignedSeats = data.gapList.reduce((max, r) => Math.max(max, r.unassignedBranchSeats ?? 0), 0);

  if (data.isPending && data.gapList.length === 0) {
    return <ManagerAccountsSeatGapReportLoadingState />;
  }

  return (
    <div className="space-y-6" data-route-view={view} data-route-id={id}>
      {data.error && (
        <div role="alert" className="rounded-2xl border border-danger bg-danger-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-semibold text-danger-text">{data.error}</span>
          <button
            type="button"
            onClick={() => void data.refetchReport()}
            className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-lg border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
          >
            {tErrors('RETRY')}
          </button>
        </div>
      )}

      <ManagerAccountsSeatGapReportHeader
        isRefreshing={data.isFetching}
        isExportingCsv={data.isExportingCsv}
        onPrint={() => window.print()}
        onExportServerCsv={() => void data.exportServerCsv()}
        onRefresh={() => void data.refetchReport()}
      />

      <ManagerAccountsSeatGapReportSectionErrorBoundary sectionName="time_horizon" title={tErrors('SECTION_ERROR')} retryLabel={tErrors('RETRY')}>
        <ManagerAccountsSeatGapReportTimeHorizonBar
          timeHorizon={filters.timeHorizon}
          onChangeTimeHorizon={(h) => { filters.setTimeHorizon(h); setPage(0); }}
          customStartDate={filters.customStartDate}
          onCustomStartDateChange={filters.setCustomStartDate}
          customEndDate={filters.customEndDate}
          onCustomEndDateChange={filters.setCustomEndDate}
          activeCount={visible.length}
        />
      </ManagerAccountsSeatGapReportSectionErrorBoundary>

      {unassignedSeats > 0 && (
        <div role="status" className="rounded-2xl border border-warning bg-warning-bg px-4 py-3 text-xs font-semibold text-warning-text">
          {tUi('unassigned_seats_notice', { count: unassignedSeats })}
        </div>
      )}

      <ManagerAccountsSeatGapReportSectionErrorBoundary sectionName="kpis" title={tErrors('SECTION_ERROR')} retryLabel={tErrors('RETRY')}>
        <ManagerAccountsSeatGapReportKpis
          visibleCount={visible.length}
          totalLossFormatted={formatCurrency(totalLoss)}
          avgGapDays={avgGapDays}
          maintenanceCount={maintenanceCount}
          isError={Boolean(data.error)}
          labels={{
            totalGapSeats: tUi('total_gap_seats'),
            revenueLoss: tUi('revenue_loss'),
            avgGapDays: tUi('avg_gap_days'),
            underMaintenance: tUi('under_maintenance'),
          }}
        />
      </ManagerAccountsSeatGapReportSectionErrorBoundary>

      <ManagerAccountsSeatGapReportSectionErrorBoundary sectionName="toolbar" title={tErrors('SECTION_ERROR')} retryLabel={tErrors('RETRY')}>
        <ManagerAccountsSeatGapReportToolbar
          shiftFilter={filters.shiftFilter}
          onShiftChange={(s) => { filters.setShiftFilter(s); setPage(0); }}
          statusFilter={filters.statusFilter}
          onStatusChange={(s) => { filters.setStatusFilter(s); setPage(0); }}
          floorFilter={filters.floorFilter}
          onFloorChange={(f) => { filters.setFloorFilter(f); setPage(0); }}
          searchQuery={filters.searchQuery}
          onSearchChange={(q) => { filters.setSearchQuery(q); setPage(0); }}
          floors={floors}
          shiftOptions={shiftOptions}
          counts={{
            all: data.gapList.length,
            morning: data.gapList.filter((r) => matchesShiftBucket(r.shift, 'Morning')).length,
            afternoon: data.gapList.filter((r) => matchesShiftBucket(r.shift, 'Afternoon')).length,
            evening: data.gapList.filter((r) => matchesShiftBucket(r.shift, 'Evening')).length,
            fullDay: data.gapList.filter((r) => matchesShiftBucket(r.shift, 'Full Day')).length,
            night: data.gapList.filter((r) => matchesShiftBucket(r.shift, 'Night')).length,
          }}
          onResetFilters={handleResetFilters}
        />
      </ManagerAccountsSeatGapReportSectionErrorBoundary>

      <ManagerAccountsSeatGapReportSectionErrorBoundary sectionName="table" title={tErrors('SECTION_ERROR')} retryLabel={tErrors('RETRY')}>
        <ManagerAccountsSeatGapReportTable
          paginated={paginated}
          visibleCount={visible.length}
          totalRows={totalRows}
          startItem={startItem}
          endItem={endItem}
          effectivePage={effectivePage}
          pageCount={pageCount}
          pageSize={pageSize}
          setPage={setPage}
          setPageSize={setPageSize}
          sortField={sortField}
          sortDirection={sortDirection}
          onToggleSort={toggleSort}
          searchQuery={filters.searchQuery}
          locale={locale}
          formatCurrency={formatCurrency}
          onViewSeat={setSelectedSeat}
          onRetargetSeat={setRetargetSeat}
          onToggleSeatStatus={(s) => void handleToggleSeatStatus(s)}
          isUpdatingStatus={data.isUpdatingStatus}
          onResetFilters={handleResetFilters}
        />
      </ManagerAccountsSeatGapReportSectionErrorBoundary>

      <ManagerAccountsSeatGapReportDetailsModal
        isOpen={Boolean(selectedSeat)}
        seat={selectedSeat}
        formatCurrency={formatCurrency}
        onClose={() => setSelectedSeat(null)}
        onToggleStatus={(s) => void handleToggleSeatStatus(s)}
        onRetargetLeads={(s) => { setSelectedSeat(null); setRetargetSeat(s); }}
        isUpdatingStatus={data.isUpdatingStatus}
      />

      <ManagerAccountsSeatGapReportRetargetModal
        isOpen={Boolean(retargetSeat)}
        seat={retargetSeat}
        onClose={() => setRetargetSeat(null)}
      />
    </div>
  );
}
