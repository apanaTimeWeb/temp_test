'use client';
// RESPONSIBILITY: AdminSeatMatrixSeatMatrixPage component owned by admin_seat_matrix; responsibility folder: admin_seat_matrix_components_views.

import { AdminSeatsMatrixBulkDeleteModal } from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixBulkDeleteModal';
import AdminSeatsMatrixBulkGenerateModal from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixBulkGenerateModal';
import { AdminSeatsMatrixFloorPlanView } from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixFloorPlanView';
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
import { useAdminSeatMatrixOptions, useAdminSeatMatrixSeatMatrix } from '@/app/frontend_admin/admin_seats/seats_matrix/hooks/useAdminSeatsMatrixSeatMatrix';
import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';
import { printSeatMatrixRosterHtml } from '@/app/frontend_admin/admin_seats/seats_matrix/utils/adminSeatsMatrixPrintHtml';
import {
  exportSeatMatrixCsvFile,
  exportSeatMatrixExcelFile,
} from '@/app/frontend_admin/admin_seats/seats_matrix/utils/adminSeatsMatrixSpreadsheet';
import { resolveAdminSeatsMatrixErrorMessage } from '@/app/frontend_admin/admin_seats/seats_matrix/utils/resolveAdminSeatsMatrixErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { formatTime12h } from '@/lib/format_time_12h';
import { format } from 'date-fns';
import { Clock, Filter, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

type SeatStatusFilter = (typeof ADMIN_SEAT_MATRIX_STATUS_FILTER_OPTIONS)[number];

function parseStatusFilter(value: string): SeatStatusFilter {
  return ADMIN_SEAT_MATRIX_STATUS_FILTER_OPTIONS.find((item) => item === value) ?? 'all';
}

export function AdminSeatMatrixSeatMatrixPage() {
  const t = useTranslations('ADMIN_SEAT_MATRIX');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key as Parameters<typeof t.has>[0])
      ? t(key as Parameters<typeof t>[0], values)
      : fallback;
  const { allocateSeat, vacateSeat, toggleMaintenance, quickShiftChange, bulkGenerateSeats, bulkDeleteSeats, isMutating, isBulkGenerating, isBulkDeleting, bulkProgress } = useAdminSeatsMatrixMutations();

  const { selectedBranch, selectedBranchId, isAllBranches, branches } = useAdminBranch();
  const activeBranchFilter = !isAllBranches && selectedBranch ? selectedBranch.name : 'All Branches';
  const [activeTab, setActiveTab] = useAdminApplicationInfrastructureUrlQueryState<string>('shift', 'All');
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<SeatStatusFilter>('status', 'all', { validValues: ADMIN_SEAT_MATRIX_STATUS_FILTER_OPTIONS });
  const [searchQuery, setSearchQuery] = useAdminApplicationInfrastructureUrlQueryState<string>('q', '');
  const [viewMode, setViewMode] = useAdminApplicationInfrastructureUrlQueryState<'grid' | 'table'>('view', 'grid', { validValues: ['grid', 'table'] });
  const [selectedSeat, setSelectedSeat] = useState<AdminSeatMatrixSeatMatrixViewModel | null>(null);
  const [date] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [isBulkGenerateOpen, setIsBulkGenerateOpen] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);

  const seatMatrixQuery = useAdminSeatMatrixSeatMatrix();
  const optionsQuery = useAdminSeatMatrixOptions(selectedBranchId, true);
  const rawSeats = useMemo(() => seatMatrixQuery.data ?? [], [seatMatrixQuery.data]);
  const isPending = seatMatrixQuery.isPending;

  const shiftTabs = useMemo(() => {
    const names = new Set<string>(['All']);
    for (const sh of optionsQuery.data?.shifts ?? []) {
      if (sh.name?.trim()) names.add(sh.name.trim());
    }
    for (const s of rawSeats) {
      if (s.shift?.trim()) names.add(s.shift.trim());
    }
    return names.size > 1 ? Array.from(names) : [...ADMIN_SEAT_MATRIX_SHIFTS];
  }, [optionsQuery.data?.shifts, rawSeats]);

  const shiftTimingsHint = useMemo(() => {
    const list = optionsQuery.data?.shifts ?? [];
    const hasKey = (k: string) => typeof t.has === 'function' && t.has(k as Parameters<typeof t.has>[0]);
    if (list.length === 0) {
      return hasKey('shiftTimingsLiveHint') ? t('shiftTimingsLiveHint' as Parameters<typeof t>[0]) : 'Shift Timings: Live DB shifts';
    }
    const formatted = list.slice(0, 4).map((sh) => `${sh.name} (${formatTime12h(sh.startTime)}–${formatTime12h(sh.endTime)})`).join(' • ');
    return hasKey('shiftTimingsHint') ? t('shiftTimingsHint' as Parameters<typeof t>[0], { list: formatted }) : `Shift Timings: ${formatted}`;
  }, [optionsQuery.data?.shifts, t]);

  const branchFilteredSeats = useMemo(() => {
    if (isAllBranches || activeBranchFilter === 'All Branches') return rawSeats;
    const filterLower = activeBranchFilter.trim().toLowerCase();
    return rawSeats.filter((seat) => {
      if (selectedBranch && seat.branchId) return seat.branchId === selectedBranch.id;
      return (seat.branchName || '').trim().toLowerCase() === filterLower;
    });
  }, [rawSeats, activeBranchFilter, isAllBranches, selectedBranch]);

  const visible = useMemo(() => {
    const mapped = activeTab === 'All'
      ? branchFilteredSeats
      : branchFilteredSeats.map((seat) => {
          if (seat.status === 'maintenance' || seat.hardwareStatus === 'MAINTENANCE' || seat.hardwareStatus === 'BROKEN') {
            return seat;
          }
          const tabLower = activeTab.trim().toLowerCase();
          const entries = Object.entries(seat.shiftAllocations ?? {});
          const hit = entries.find(([k]) => {
            const lk = k.trim().toLowerCase();
            return lk === tabLower || lk.includes('full day');
          });
          if (hit) {
            const a = hit[1];
            return {
              ...seat,
              status: a.occupancyStatus ?? 'occupied',
              student: a.studentName ?? undefined,
              smartId: a.memberCode ?? undefined,
              phone: a.phone ?? undefined,
              shift: a.shiftName ?? hit[0],
              plan: a.planName ?? undefined,
              locker: a.lockerCode ?? undefined,
              validFrom: a.validFrom ?? undefined,
              expiry: a.expiryDate ?? undefined,
            };
          }
          const seatShiftLower = (seat.shift ?? '').trim().toLowerCase();
          if (seat.status !== 'free' && seatShiftLower && (seatShiftLower === tabLower || seatShiftLower.includes('full day'))) {
            return seat;
          }
          return {
            ...seat,
            status: 'free' as const,
            student: undefined,
            smartId: undefined,
            phone: undefined,
            shift: activeTab,
            plan: undefined,
            locker: undefined,
            validFrom: undefined,
            expiry: undefined,
          };
        });
    return mapped.filter((seat) => {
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
    const occupied = branchFilteredSeats.filter((s) => s.status === 'occupied' || s.status === 'expiring' || s.status === 'expired').length;
    const expiringOrMaint = branchFilteredSeats.filter((s) => s.status === 'expiring' || s.status === 'expired' || s.status === 'maintenance').length;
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
        onOpenBulkDelete={() => setIsBulkDeleteOpen(true)}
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
            {shiftTabs.map((tab) => {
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
                  {tab === 'All' ? t('allShifts') : tab}
                </button>
              );
            })}
          </div>
          <div className="text-xs text-text-secondary font-medium flex items-center gap-2">
            <Clock size={14} className="text-primary-text" aria-hidden="true" />
            <span>{shiftTimingsHint}</span>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2.5 flex-1 min-w-0 w-full sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative">
              <Filter size={13} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(parseStatusFilter(e.target.value))}
                aria-label="Filter seats by status"
                className="min-h-11 w-full sm:w-auto ps-8 pe-7 py-2 text-xs rounded-xl border border-border bg-input text-text-primary font-semibold focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring cursor-pointer"
              >
                <option value="all">{tOr('filterAllStatuses', `All Statuses (${branchFilteredSeats.length})`, { count: branchFilteredSeats.length })}</option>
                <option value="free">{tOr('filterAvailableFree', `Available Free (${branchFilteredSeats.filter((s) => s.status === 'free').length})`, { count: branchFilteredSeats.filter((s) => s.status === 'free').length })}</option>
                <option value="occupied">{tOr('filterOccupiedOnly', `Occupied Only (${branchFilteredSeats.filter((s) => s.status === 'occupied').length})`, { count: branchFilteredSeats.filter((s) => s.status === 'occupied').length })}</option>
                <option value="expiring">{tOr('filterExpiringSoon', `Expiring Soon (${branchFilteredSeats.filter((s) => s.status === 'expiring').length})`, { count: branchFilteredSeats.filter((s) => s.status === 'expiring').length })}</option>
                <option value="expired">{tOr('filterExpired', `Expired (${branchFilteredSeats.filter((s) => s.status === 'expired').length})`, { count: branchFilteredSeats.filter((s) => s.status === 'expired').length })}</option>
                <option value="maintenance">{tOr('filterMaintenance', `Maintenance (${branchFilteredSeats.filter((s) => s.status === 'maintenance').length})`, { count: branchFilteredSeats.filter((s) => s.status === 'maintenance').length })}</option>
              </select>
            </div>

            <div className="relative flex-1 min-w-0 w-full sm:min-w-52 sm:max-w-sm">
              <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" aria-hidden="true" />
              <input
                maxLength={100}
                type="text"
                data-testid="admin_seat_matrix-search-input"
                aria-label="Search seats by seat ID, student name, phone, or plan"
                placeholder={tOr('searchFloorPlaceholder', 'Search seat (S-01), student, phone, plan...')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-h-11 w-full ps-8 pe-11 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search" className="inline-flex h-11 w-11 items-center justify-center absolute end-0 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface-highlight text-text-secondary border border-border">
            {tOr('showingDesksCount', `Showing ${visible.length} of ${branchFilteredSeats.length} Desks`, { visible: visible.length, total: branchFilteredSeats.length })}
          </span>
        </div>
      </div>

      {isBulkGenerating && bulkProgress && (
        <div role="status" aria-live="polite" data-testid="admin_seat_matrix-bulk-progress" className="rounded-2xl border border-border-focus bg-primary-subtle px-4 py-3 text-xs sm:text-sm font-semibold text-primary-text flex items-center justify-between gap-3">
          <span>Adding seats to floor plan… ({bulkProgress.done} / {bulkProgress.total})</span>
          <span className="font-mono tabular-nums">{Math.round((bulkProgress.done / Math.max(1, bulkProgress.total)) * 100)}%</span>
        </div>
      )}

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
            {t('retry')}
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

      <AdminSeatsMatrixBulkDeleteModal
        isOpen={isBulkDeleteOpen}
        onClose={() => setIsBulkDeleteOpen(false)}
        branches={branches}
        defaultBranchId={selectedBranchId}
        seats={rawSeats}
        isSubmitting={isBulkDeleting}
        onDeleteRange={(payload) => {
          bulkDeleteSeats(payload, () => setIsBulkDeleteOpen(false));
        }}
      />
    </div>
  );
}

export default AdminSeatMatrixSeatMatrixPage;
