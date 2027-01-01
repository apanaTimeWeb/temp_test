'use client';
// RESPONSIBILITY: AdminLockersLockerMatrixPage component owned by admin_lockers; responsibility folder: admin_lockers_components_views.

import { AdminLockersMatrixBulkDeleteModal } from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixBulkDeleteModal';
import { AdminLockersMatrixBulkGenerateModal } from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixBulkGenerateModal';
import { AdminLockersMatrixDetailModal } from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixDetailModal';
import { AdminLockersMatrixDisplayViews } from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixDisplayViews';
import { AdminLockersMatrixHeader } from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixHeader';
import AdminLockersLockerMatrixStats from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixLockerMatrixStats';
import { AdminLockersMatrixSettingsModal, type LockerPricingPolicy } from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixSettingsModal';
import { useAdminLockersLockerMatrix, useAdminLockerPolicy } from '@/app/frontend_admin/admin_lockers/lockers_matrix/hooks/useAdminLockersMatrixLockerMatrix';
import { useAdminLockersMatrixMutations } from '@/app/frontend_admin/admin_lockers/lockers_matrix/hooks/useAdminLockersMatrixMutations';
import type { AdminLockersLockerMatrixViewModel } from '@/app/frontend_admin/admin_lockers/lockers_matrix/types/AdminLockersMatrixTypes';
import { printLockersMatrixRoster } from '@/app/frontend_admin/admin_lockers/lockers_matrix/utils/adminLockersMatrixPrintHtml';
import { exportLockersMatrixCsv, exportLockersMatrixExcel } from '@/app/frontend_admin/admin_lockers/lockers_matrix/utils/adminLockersMatrixSpreadsheet';
import { resolveAdminLockersMatrixErrorMessage } from '@/app/frontend_admin/admin_lockers/lockers_matrix/utils/resolveAdminLockersMatrixErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { Search, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

function isValidLockerStatusFilter(val: string | null): val is 'all' | 'free' | 'occupied' | 'maintenance' {
  return val === 'all' || val === 'free' || val === 'occupied' || val === 'maintenance';
}

const LEGEND_ITEMS: Array<{ label: string; dot: string }> = [
  { dot: 'bg-success-text', label: 'statusFree' },
  { dot: 'bg-danger-text', label: 'statusOccupied' },
  { dot: 'bg-warning-text', label: 'statusMaintenance' },
];

export function AdminLockersLockerMatrixPage() {
  const t = useTranslations('ADMIN_LOCKERS');
  const tOr = (key: string, fallback: string) =>
    typeof t.has === 'function' && t.has(key as Parameters<typeof t.has>[0])
      ? t(key as Parameters<typeof t>[0])
      : fallback;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { allocateLocker, vacateLocker, setMaintenanceStatus, deleteLocker, createLocker, bulkCreateLockers, bulkDeleteLockers, savePolicy, isCreatingLocker, isBulkGeneratingLockers, isBulkDeletingLockers } = useAdminLockersMatrixMutations();

  const { branches, selectedBranchId, selectedBranch, isAllBranches } = useAdminBranch();
  const [activeBranchFilter, setActiveBranchFilter] = useState('All Branches');
  const [searchQuery, setSearchQuery] = useState(() => searchParams?.get('q') ?? '');
  const initialStatus = searchParams?.get('status') ?? null;
  const [statusFilter, setStatusFilter] = useState<'all' | 'free' | 'occupied' | 'maintenance'>(
    isValidLockerStatusFilter(initialStatus) ? initialStatus : 'all',
  );
  const [selectedLocker, setSelectedLocker] = useState<AdminLockersLockerMatrixViewModel | null>(null);
  const initialView = searchParams?.get('view');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>(initialView === 'table' ? 'table' : 'grid');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [newLockerCode, setNewLockerCode] = useState('');

  const policyQuery = useAdminLockerPolicy(selectedBranchId);
  const pricingPolicy: LockerPricingPolicy = useMemo(() => ({
    monthlyRent: policyQuery.data?.monthlyRent ?? 0,
    securityDeposit: policyQuery.data?.securityDeposit ?? 0,
    lostKeyFee: policyQuery.data?.lostKeyFee ?? 0,
    lateFeePerDay: policyQuery.data?.lateFeePerDay ?? 0,
    branchName: selectedBranch?.name ?? 'All Branches',
    currency: policyQuery.data?.currency ?? 'INR',
  }), [policyQuery.data, selectedBranch?.name]);

  const syncUrlParams = useCallback(
    (next: { q?: string; status?: 'all' | 'free' | 'occupied' | 'maintenance'; view?: 'grid' | 'table' }) => {
      if (!pathname || !router?.replace) return;
      const params = new URLSearchParams(searchParams?.toString() ?? '');
      const qVal = next.q !== undefined ? next.q : searchQuery;
      const sVal = next.status !== undefined ? next.status : statusFilter;
      const vVal = next.view !== undefined ? next.view : viewMode;

      if (qVal.trim()) params.set('q', qVal);
      else params.delete('q');
      if (sVal !== 'all') params.set('status', sVal);
      else params.delete('status');
      if (vVal !== 'grid') params.set('view', vVal);
      else params.delete('view');

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams, searchQuery, statusFilter, viewMode],
  );

  const lockerMatrixQuery = useAdminLockersLockerMatrix(selectedBranchId);
  const lockers = useMemo(() => lockerMatrixQuery.data ?? [], [lockerMatrixQuery.data]);
  const isPending = lockerMatrixQuery.isPending;
  const errorMessage = lockerMatrixQuery.isError && lockerMatrixQuery.data === undefined
    ? resolveAdminLockersMatrixErrorMessage(lockerMatrixQuery.error, {
        network: t('lockerErrorNetwork'),
        timeout: t('lockerErrorTimeout'),
        generic: t('lockerMatrixLoadError'),
      })
    : null;

  useEffect(() => {
    setActiveBranchFilter(!isAllBranches && selectedBranch ? selectedBranch.name : 'All Branches');
  }, [isAllBranches, selectedBranch]);

  const branchScopedLockers = useMemo(() => lockers.filter((locker) => {
    if (!isAllBranches && selectedBranch) {
      if (locker.branchId) return locker.branchId === selectedBranchId;
      return (locker.branchName || '').trim().toLowerCase() === selectedBranch.name.trim().toLowerCase();
    }
    return true;
  }), [lockers, isAllBranches, selectedBranch, selectedBranchId]);

  const visibleLockers = useMemo(() => branchScopedLockers.filter((locker) => {
    if (statusFilter !== 'all' && locker.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const idMatches = locker.id.toLowerCase().includes(q) || `l-${locker.id}`.toLowerCase().includes(q);
      const studentMatches = locker.student?.toLowerCase().includes(q) ?? false;
      const phoneMatches = locker.phone?.includes(q) ?? false;
      const smartIdMatches = locker.smartId?.toLowerCase().includes(q) ?? false;
      if (!idMatches && !studentMatches && !phoneMatches && !smartIdMatches) return false;
    }
    return true;
  }), [branchScopedLockers, statusFilter, searchQuery]);

  const stats = useMemo(() => ({
    total: branchScopedLockers.length,
    free: branchScopedLockers.filter((l) => l.status === 'free').length,
    occupied: branchScopedLockers.filter((l) => l.status === 'occupied').length,
    maintenance: branchScopedLockers.filter((l) => l.status === 'maintenance').length,
    unknown: branchScopedLockers.filter((l) => l.status === 'unknown').length,
  }), [branchScopedLockers]);

  const handleAllocate = (allocData: { allottedMemberId?: string; student: string; smartId?: string; expiry?: string }) => {
    if (!selectedLocker) return;
    allocateLocker(selectedLocker, allocData, () => setSelectedLocker(null));
  };

  const handleVacate = () => {
    if (!selectedLocker) return;
    vacateLocker(selectedLocker, () => setSelectedLocker(null));
  };

  const handleSetMaintenance = (isMaintenance: boolean) => {
    if (!selectedLocker) return;
    setMaintenanceStatus(selectedLocker, isMaintenance, () => setSelectedLocker(null));
  };

  return (
    <div className="min-w-0 space-y-6">
      <AdminLockersMatrixHeader
        selectedBranchName={selectedBranch?.name}
        viewMode={viewMode}
        onViewModeChange={(mode) => {
          setViewMode(mode);
          syncUrlParams({ view: mode });
        }}
        isAddOpen={isAddOpen}
        onToggleAdd={() => setIsAddOpen((prev) => !prev)}
        newLockerCode={newLockerCode}
        onNewLockerCodeChange={setNewLockerCode}
        isCreatingLocker={isCreatingLocker}
        onCreateLockerSubmit={() =>
          createLocker(selectedBranchId, newLockerCode, () => {
            setNewLockerCode('');
            setIsAddOpen(false);
          })
        }
        onOpenBulk={() => setIsBulkOpen(true)}
        onOpenBulkDelete={() => setIsBulkDeleteOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        pricingPolicy={pricingPolicy}
        hasVisibleLockers={visibleLockers.length > 0}
        onExportCsv={() => exportLockersMatrixCsv(visibleLockers, activeBranchFilter)}
        onExportExcel={() => exportLockersMatrixExcel(visibleLockers, activeBranchFilter)}
        onPrint={() => printLockersMatrixRoster(visibleLockers, activeBranchFilter, stats, pricingPolicy)}
      />

      <AdminLockersLockerMatrixStats
        total={stats.total}
        free={stats.free}
        occupied={stats.occupied}
        maintenance={stats.maintenance}
        unknown={stats.unknown}
      />

      <div className="flex flex-col gap-3.5 rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input id="adm-lockers-matrix-locker-matrix-page-search-query" name="adm-lockers-matrix-locker-matrix-page-search-query"
              maxLength={100}
              type="text"
              placeholder={tOr('lockerSearchPlaceholder', 'Search by locker number (#05), student name, phone...')}
              value={searchQuery}
              onChange={(e) => {
                const nextQ = e.target.value;
                setSearchQuery(nextQ);
                syncUrlParams({ q: nextQ });
              }}
              className="min-h-11 w-full rounded-xl border border-border-input bg-input ps-9 pe-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'free', 'occupied', 'maintenance'] as const).map((filter) => (
              <button key={filter} type="button" aria-pressed={statusFilter === filter} onClick={() => { setStatusFilter(filter); syncUrlParams({ status: filter }); }} className={`min-h-11 rounded-lg px-3 py-1 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer ${statusFilter === filter ? 'bg-primary text-on-primary shadow-card' : 'border border-border bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover'}`}>
                {filter === 'all' ? tOr('lockerFilterAll', 'All Lockers') : filter === 'free' ? tOr('lockerStatusAvailableFree', 'Available Free') : filter === 'occupied' ? t('statusOccupied') : t('statusMaintenance')}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-surface-highlight p-3 text-xs text-text-secondary">
        <span className="font-semibold uppercase tracking-wider text-text-secondary text-xs">{tOr('lockerLegendLabel', 'Legend:')}</span>
        {LEGEND_ITEMS.map((item) => (
          <div key={item.label} className="inline-flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${item.dot}`} aria-hidden="true" />
            <span className="text-text-primary font-medium">{t(item.label)}</span>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        {isPending ? (
          <div className="py-16 text-center text-text-secondary" role="status">{t('loadingLockerMatrix')}</div>
        ) : errorMessage ? (
          <div className="py-16 text-center">
            <p className="mb-3 text-danger-text font-semibold">{errorMessage}</p>
            <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer" onClick={() => { void lockerMatrixQuery.refetch(); }}>{t('retry')}</button>
          </div>
        ) : visibleLockers.length === 0 ? (
          <div className="py-16 text-center text-text-secondary">{t('noLockersFound')}</div>
        ) : (
          <AdminLockersMatrixDisplayViews viewMode={viewMode} visibleLockers={visibleLockers} selectedBranchName={selectedBranch?.name} onSelectLocker={setSelectedLocker} />
        )}
      </div>

      <AdminLockersMatrixDetailModal
        locker={selectedLocker}
        branchName={selectedBranch?.name}
        monthlyRent={pricingPolicy.monthlyRent}
        onClose={() => setSelectedLocker(null)}
        onAllocate={handleAllocate}
        onVacate={handleVacate}
        onSetMaintenance={handleSetMaintenance}
        onDelete={() => { if (selectedLocker) deleteLocker(selectedLocker, () => setSelectedLocker(null)); }}
      />

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
          <ShieldAlert size={16} className="text-primary-text" aria-hidden="true" />
          <span>{tOr('lockerGovernanceTitle', 'HQ Asset Governance & Desk Operations Boundary')}</span>
        </div>
        <p className="mt-1 text-xs text-text-secondary">
          {tOr('lockerGovernanceDesc', 'Lockers are physical branch assets governed by branch-level custody. Physical key handovers, locker allotment at admission, and key deposits are managed on-site by Branch Managers. Central Admin oversees network-wide inventory, branch utilization ratios, and scheduled maintenance audits.')}
        </p>
      </div>

      <AdminLockersMatrixSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentPolicy={pricingPolicy}
        onSavePolicy={(updated) => savePolicy({
            ...(!isAllBranches && selectedBranchId && selectedBranchId.toUpperCase() !== 'ALL' ? { branchId: selectedBranchId } : {}),
            monthlyRentMinor: Math.round(updated.monthlyRent * 100),
            securityDepositMinor: Math.round(updated.securityDeposit * 100),
            lostKeyFeeMinor: Math.round(updated.lostKeyFee * 100),
            lateFeePerDayMinor: Math.round(updated.lateFeePerDay * 100),
            currency: updated.currency ?? 'INR',
          })}
      />
      <AdminLockersMatrixBulkGenerateModal
        isOpen={isBulkOpen}
        onClose={() => setIsBulkOpen(false)}
        branches={branches}
        defaultBranchId={selectedBranchId}
        existingLockerCodes={visibleLockers.map((l) => l.id)}
        isSubmitting={isBulkGeneratingLockers}
        onGenerate={(payload) => {
          bulkCreateLockers(payload, () => setIsBulkOpen(false));
        }}
      />
      <AdminLockersMatrixBulkDeleteModal
        isOpen={isBulkDeleteOpen}
        onClose={() => setIsBulkDeleteOpen(false)}
        branches={branches}
        defaultBranchId={selectedBranchId}
        lockers={lockers}
        isSubmitting={isBulkDeletingLockers}
        onDeleteRange={(payload) => {
          bulkDeleteLockers(payload, () => setIsBulkDeleteOpen(false));
        }}
      />
    </div>
  );
}

export default AdminLockersLockerMatrixPage;
