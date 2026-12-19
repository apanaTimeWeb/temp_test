'use client';
// RESPONSIBILITY: AdminSeatMatrixSeatMatrixPage component owned by admin_seat_matrix; responsibility folder: admin_seat_matrix_components_views.

import AdminSeatsMatrixBulkGenerateModal from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixBulkGenerateModal';
import {
  AdminSeatsMatrixFloorPlanView,
  computeSeatShiftOccupancy,
} from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixFloorPlanView';
import { AdminSeatsMatrixHeader } from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixHeader';
import { AdminSeatsMatrixKpiGrid } from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixKpiGrid';
import {
  AdminSeatsMatrixSeatDetailModal,
  type SeatAllocationInput,
} from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixSeatDetailModal';
import {
  ADMIN_SEAT_MATRIX_SHIFTS,
  ADMIN_SEAT_MATRIX_STATUS_FILTER_OPTIONS,
} from '@/app/frontend_admin/admin_seats/seats_matrix/constants/admin_seats_matrix.constants';
import { useAdminSeatsMatrixMutations } from '@/app/frontend_admin/admin_seats/seats_matrix/hooks/useAdminSeatsMatrixMutations';
import { useAdminSeatMatrixSeatMatrix } from '@/app/frontend_admin/admin_seats/seats_matrix/hooks/useAdminSeatsMatrixSeatMatrix';
import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';
import { printSeatMatrixRosterHtml } from '@/app/frontend_admin/admin_seats/seats_matrix/utils/adminSeatsMatrixPrintHtml';
import {
  exportSeatMatrixCsvFile,
  exportSeatMatrixExcelFile,
} from '@/app/frontend_admin/admin_seats/seats_matrix/utils/adminSeatsMatrixSpreadsheet';
import { resolveAdminSeatsMatrixErrorMessage } from '@/app/frontend_admin/admin_seats/seats_matrix/utils/resolveAdminSeatsMatrixErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { format } from 'date-fns';
import { Clock, Filter, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

type SeatStatusFilter = (typeof ADMIN_SEAT_MATRIX_STATUS_FILTER_OPTIONS)[number];

function parseStatusFilter(value: string): SeatStatusFilter {
  return ADMIN_SEAT_MATRIX_STATUS_FILTER_OPTIONS.find((item) => item === value) ?? 'all';
}

export function AdminSeatMatrixSeatMatrixPage() {
  const t = useTranslations('ADMIN_SEAT_MATRIX');
  const { allocateSeat, vacateSeat, toggleMaintenance, quickShiftChange, bulkGenerateSeats, isMutating } = useAdminSeatsMatrixMutations();

  const { selectedBranch, isAllBranches, branches } = useAdminBranch();
  const [activeBranchFilter, setActiveBranchFilter] = useState('All Branches');
  const [activeTab, setActiveTab] = useAdminApplicationInfrastructureUrlQueryState<(typeof ADMIN_SEAT_MATRIX_SHIFTS)[number]>('shift', 'All', { validValues: ADMIN_SEAT_MATRIX_SHIFTS });
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<SeatStatusFilter>('status', 'all', { validValues: ADMIN_SEAT_MATRIX_STATUS_FILTER_OPTIONS });
  const [searchQuery, setSearchQuery] = useAdminApplicationInfrastructureUrlQueryState<string>('q', '');
  const [viewMode, setViewMode] = useAdminApplicationInfrastructureUrlQueryState<'grid' | 'table'>('view', 'grid', { validValues: ['grid', 'table'] });
  const [selectedSeat, setSelectedSeat] = useState<AdminSeatMatrixSeatMatrixViewModel | null>(null);
  const [date] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [isBulkGenerateOpen, setIsBulkGenerateOpen] = useState(false);

  const seatMatrixQuery = useAdminSeatMatrixSeatMatrix();
  const rawSeats = seatMatrixQuery.data ?? [];
  const isPending = seatMatrixQuery.isPending;

  useEffect(() => {
    setActiveBranchFilter(!isAllBranches && selectedBranch ? selectedBranch.name : 'All Branches');
  }, [isAllBranches, selectedBranch]);

  const branchFilteredSeats = useMemo(() => {
    if (activeBranchFilter === 'All Branches') return rawSeats;
    const filterLower = activeBranchFilter.toLowerCase();
    return rawSeats.filter((seat) => {
      const bName = (seat.branchName || '').toLowerCase();
      const bId = (seat.branchId || '').toLowerCase();
      return bName.includes(filterLower) || filterLower.includes(bName) || bId.includes(filterLower);
    });
  }, [rawSeats, activeBranchFilter]);

  const visible = useMemo(() => {
    return branchFilteredSeats.filter((seat) => {
      if (activeTab !== 'All') {
        const dots = computeSeatShiftOccupancy(seat);
        if (activeTab === 'Morning' && seat.status !== 'free' && seat.status !== 'maintenance' && !dots.morning) return false;
        if (activeTab === 'Afternoon' && seat.status !== 'free' && seat.status !== 'maintenance' && !dots.afternoon) return false;
        if (activeTab === 'Evening' && seat.status !== 'free' && seat.status !== 'maintenance' && !dots.evening) return false;
        if (activeTab === 'Night' && seat.status !== 'free' && seat.status !== 'maintenance' && !dots.night) return false;
        if (activeTab === 'Full Day' && seat.status !== 'free' && seat.status !== 'maintenance' && seat.shift !== 'Full Day') return false;
      }
      if (statusFilter !== 'all' && seat.status !== statusFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const hit =
          seat.id.toLowerCase().includes(q) ||
          `s-${seat.id}`.toLowerCase().includes(q) ||
          Boolean(seat.student?.toLowerCase().includes(q)) ||
          Boolean(seat.smartId?.toLowerCase().includes(q)) ||
          Boolean(seat.phone?.toLowerCase().includes(q)) ||
          Boolean(seat.plan?.toLowerCase().includes(q)) ||
          Boolean(seat.shift?.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [branchFilteredSeats, activeTab, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = branchFilteredSeats.length;
    const free = branchFilteredSeats.filter((s) => s.status === 'free').length;
    const occupied = branchFilteredSeats.filter((s) => s.status === 'occupied').length;
    const expiringOrMaint = branchFilteredSeats.filter((s) => s.status === 'expiring' || s.status === 'maintenance').length;
    const occupancyRate = total > 0 ? Math.round((occupied / total) * 100) : 0;
    return { total, free, occupied, expiringOrMaint, occupancyRate };
  }, [branchFilteredSeats]);

  const handleAllocateSeat = (input: SeatAllocationInput) => {
    if (!selectedSeat) return;
    allocateSeat(selectedSeat, input, () => setSelectedSeat(null));
  };

  const handleVacateSeat = () => {
    if (!selectedSeat) return;
    vacateSeat(selectedSeat, () => setSelectedSeat(null));
  };

  const handleToggleMaintenance = (targetStatus: 'maintenance' | 'free') => {
    if (!selectedSeat) return;
    toggleMaintenance(selectedSeat, targetStatus, () => setSelectedSeat(null));
  };

  const handleQuickShiftChange = (nextShift: string) => {
    if (!selectedSeat) return;
    quickShiftChange(selectedSeat, nextShift, setSelectedSeat);
  };

  const handleBulkGenerateSeats = (newSeats: AdminSeatMatrixSeatMatrixViewModel[]) => {
    const firstValidBranchId = newSeats.find((s) => s.branchId && s.branchId !== 'default')?.branchId;
    const targetBranchId = firstValidBranchId || selectedBranch?.id || (branches && branches.length > 0 ? branches[0]?.id : undefined);
    bulkGenerateSeats(newSeats, targetBranchId);
  };

  return (
    <div className="min-w-0 space-y-6">
      <AdminSeatsMatrixHeader
        activeBranchFilter={activeBranchFilter}
        viewMode={viewMode}
        onSetViewMode={setViewMode}
        onOpenBulkGenerate={() => setIsBulkGenerateOpen(true)}
        onExportCsv={() => exportSeatMatrixCsvFile(visible, activeBranchFilter, date)}
        onExportExcel={() => exportSeatMatrixExcelFile(visible, activeBranchFilter, date)}
        onPrintRoster={() => printSeatMatrixRosterHtml(visible, activeBranchFilter, stats)}
      />

      <AdminSeatsMatrixKpiGrid
        total={stats.total}
        free={stats.free}
        occupied={stats.occupied}
        expiringOrMaint={stats.expiringOrMaint}
        occupancyRate={stats.occupancyRate}
        activeBranchFilter={activeBranchFilter}
      />

      <div className="rounded-2xl border border-border bg-card p-4 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Seat Shifts">
            {ADMIN_SEAT_MATRIX_SHIFTS.map((tab) => {
              const isSelected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab)}
                  className={`inline-flex min-h-11 items-center rounded-xl px-3.5 py-2 text-xs font-semibold motion-safe:transition-colors ${
                    isSelected ? 'bg-primary text-on-primary shadow-card' : 'border border-border bg-surface-highlight text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {tab === 'All' ? 'All Shifts' : tab}
                </button>
              );
            })}
          </div>
          <div className="text-xs text-text-secondary font-medium flex items-center gap-2">
            <Clock size={14} className="text-primary-text" aria-hidden="true" />
            <span>Shift Timings: M (08–12) • A (12–16) • E (16–20) • N (20–06)</span>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2.5 flex-1 min-w-0 w-full sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative">
              <Filter size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(parseStatusFilter(e.target.value))}
                aria-label="Filter seats by status"
                className="min-h-11 w-full sm:w-auto pl-8 pr-7 py-2 text-xs rounded-xl border border-border bg-input text-text-primary font-semibold focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-border-focus cursor-pointer"
              >
                <option value="all">All Statuses ({branchFilteredSeats.length})</option>
                <option value="free">Available Free ({branchFilteredSeats.filter((s) => s.status === 'free').length})</option>
                <option value="occupied">Occupied Only ({branchFilteredSeats.filter((s) => s.status === 'occupied').length})</option>
                <option value="expiring">Expiring Soon ({branchFilteredSeats.filter((s) => s.status === 'expiring').length})</option>
                <option value="maintenance">Maintenance ({branchFilteredSeats.filter((s) => s.status === 'maintenance').length})</option>
              </select>
            </div>

            <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px] sm:max-w-sm">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" aria-hidden="true" />
              <input
                maxLength={100}
                type="text"
                placeholder="Search seat (S-01), student, phone, plan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-h-11 w-full pl-8 pr-11 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-border-focus"
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search" className="inline-flex h-11 w-11 items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary">
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface-highlight text-text-secondary border border-border">
            Showing {visible.length} of {branchFilteredSeats.length} Desks
          </span>
        </div>
      </div>

      {seatMatrixQuery.isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>
            {resolveAdminSeatsMatrixErrorMessage(seatMatrixQuery.error, {
              network: t('errorNetwork'),
              timeout: t('errorTimeout'),
              generic: t('seatMatrixLoadError'),
            })}
          </span>
          <button type="button" onClick={() => void seatMatrixQuery.refetch()} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover">
            Retry
          </button>
        </div>
      )}

      <AdminSeatsMatrixFloorPlanView
        viewMode={viewMode}
        isPending={isPending}
        visible={visible}
        activeBranchFilter={activeBranchFilter}
        onSelectSeat={setSelectedSeat}
      />

      <AdminSeatsMatrixSeatDetailModal selectedSeat={selectedSeat} isMutating={isMutating} onClose={() => setSelectedSeat(null)} onAllocate={handleAllocateSeat} onVacate={handleVacateSeat} onToggleMaintenance={handleToggleMaintenance} onQuickShiftChange={handleQuickShiftChange} />

      <AdminSeatsMatrixBulkGenerateModal
        isOpen={isBulkGenerateOpen}
        onClose={() => setIsBulkGenerateOpen(false)}
        onGenerate={handleBulkGenerateSeats}
        defaultBranchName={selectedBranch?.name || (activeBranchFilter !== 'All Branches' ? activeBranchFilter : (branches[0]?.name ?? ''))}
        availableBranches={branches}
        existingSeatIds={rawSeats.map((s) => s.id)}
      />
    </div>
  );
}

export default AdminSeatMatrixSeatMatrixPage;
