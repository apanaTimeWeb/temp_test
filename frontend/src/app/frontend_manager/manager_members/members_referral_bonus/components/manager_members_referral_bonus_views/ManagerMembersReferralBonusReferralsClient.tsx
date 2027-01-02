'use client';
// RESPONSIBILITY: Orchestrate client-side view and local interactions for referral bonus management.
import { exportManagerReferralBonusCsv } from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.api';
import { ManagerMembersReferralBonusAddModal } from '@/app/frontend_manager/manager_members/members_referral_bonus/components/manager_members_referral_bonus_dialogs/ManagerMembersReferralBonusAddModal';
import { ManagerMembersReferralBonusApplyRenewalModal } from '@/app/frontend_manager/manager_members/members_referral_bonus/components/manager_members_referral_bonus_dialogs/ManagerMembersReferralBonusApplyRenewalModal';
import ManagerMembersReferralBonusKpis from '@/app/frontend_manager/manager_members/members_referral_bonus/components/manager_members_referral_bonus_views/ManagerMembersReferralBonusKpis';
import { ManagerMembersReferralBonusTable, type ReferralSortField } from '@/app/frontend_manager/manager_members/members_referral_bonus/components/manager_members_referral_bonus_views/ManagerMembersReferralBonusTable';
import { ManagerMembersReferralBonusActionConfirmModal } from '@/app/frontend_manager/manager_members/members_referral_bonus/components/manager_members_referral_bonus_views/ManagerMembersReferralBonusActionConfirmModal';
import { ManagerMembersReferralBonusDeleteModal } from '@/app/frontend_manager/manager_members/members_referral_bonus/components/manager_members_referral_bonus_views/ManagerMembersReferralBonusTableRowAndDeleteModal';
import ManagerMembersReferralBonusTimeHorizonBar, { type ManagerReferralTimeHorizon } from '@/app/frontend_manager/manager_members/members_referral_bonus/components/manager_members_referral_bonus_views/ManagerMembersReferralBonusTimeHorizonBar';
import { useManagerMembersReferralBonusCandidates } from '@/app/frontend_manager/manager_members/members_referral_bonus/hooks/useManagerMembersReferralBonusCandidates';
import { useManagerMembersReferralBonusData } from '@/app/frontend_manager/manager_members/members_referral_bonus/hooks/useManagerMembersReferralBonusData';
import type { ReferralRow, ReferralStatusFilter } from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';
import { formatReferralIstIsoDate, resolveReferralErrorKey, resolveSafeReferralErrorMessage } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusFormatting';
import { parseReferralRupeesToMinor } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusMoney';
import { getCurrentUser } from '@/lib/auth';
import { CheckCircle2, Download, Plus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export function ManagerMembersReferralBonusReferralsClient() {
  const tManagerUi = useTranslations('manager.manager_referral_bonus.ui');
  const tErrors = useTranslations('manager.manager_referral_bonus.errors');
  const tenantScope = useMemo(() => {
    const user = getCurrentUser('manager');
    return { tenantId: user?.tenantId ?? user?.libraryId ?? null, branchId: user?.branchId ?? null, userId: user?.id ?? null };
  }, []);
  const [timeHorizon, setTimeHorizon] = useState<ManagerReferralTimeHorizon>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ReferralStatusFilter>('All');
  const [methodFilter, setMethodFilter] = useState<'All' | 'Fee Discount' | 'UPI Cash'>('All');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => window.clearTimeout(t);
  }, [searchQuery]);
  const invalidCustomRange = Boolean(timeHorizon === 'custom' && customStartDate && customEndDate && customStartDate > customEndDate);
  const dateRange = useMemo(() => {
    if (timeHorizon === 'all' || invalidCustomRange) return {};
    const now = new Date();
    const todayIso = formatReferralIstIsoDate(now);
    if (timeHorizon === 'today') return { dateFrom: todayIso, dateTo: todayIso };
    if (timeHorizon === 'this_week') return { dateFrom: formatReferralIstIsoDate(new Date(now.getTime() - 7 * 86_400_000)), dateTo: todayIso };
    if (timeHorizon === 'this_month') return { dateFrom: `${todayIso.slice(0, 7)}-01`, dateTo: todayIso };
    return { ...(customStartDate ? { dateFrom: customStartDate } : {}), ...(customEndDate ? { dateTo: customEndDate } : {}) };
  }, [timeHorizon, customStartDate, customEndDate, invalidCustomRange]);
  const {
    records, meta: referralMeta, approveReferral, reverseVoucher, createReferral, deleteReferral,
    isError, error, refetch,
  } = useManagerMembersReferralBonusData(tenantScope, {
    page: page + 1,
    limit: pageSize,
    search: debouncedSearch || undefined,
    status: statusFilter !== 'All' ? statusFilter : undefined,
    method: methodFilter === 'UPI Cash' ? 'CASH_UPI' : methodFilter === 'Fee Discount' ? 'FEE_ADJUSTMENT' : undefined,
    ...dateRange,
  });
  const [deleteTarget, setDeleteTarget] = useState<ReferralRow | null>(null);
  const [actionConfirm, setActionConfirm] = useState<{ mode: 'approve' | 'reverse'; row: ReferralRow } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfirmingAction, setIsConfirmingAction] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  useEffect(() => () => { if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current); }, []);
  const [sortField, setSortField] = useState<ReferralSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [applyRenewalTarget, setApplyRenewalTarget] = useState<ReferralRow | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const renewalCandidates = useManagerMembersReferralBonusCandidates(Boolean(applyRenewalTarget), tenantScope);
  const toggleSort = (field: ReferralSortField) => {
    if (sortField === field) { if (sortDirection === 'asc') setSortDirection('desc'); else { setSortField(null); setSortDirection('asc'); } }
    else { setSortField(field); setSortDirection('asc'); }
  };

  const timeFilteredRecords = useMemo(() => {
    if (timeHorizon === 'all') return records;
    const now = new Date();
    const todayIso = formatReferralIstIsoDate(now);
    const weekStartIso = formatReferralIstIsoDate(new Date(now.getTime() - 7 * 86_400_000));
    const monthPrefix = todayIso.slice(0, 7);
    return records.filter((r) => {
      const dateStr = (r.date ?? '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return true;
      if (timeHorizon === 'today') return dateStr === todayIso;
      if (timeHorizon === 'this_week') return dateStr >= weekStartIso && dateStr <= todayIso;
      if (timeHorizon === 'this_month') return dateStr.startsWith(monthPrefix);
      if (timeHorizon === 'custom') {
        if (customStartDate && customEndDate && customStartDate > customEndDate) return false;
        if (customStartDate && dateStr < customStartDate) return false;
        if (customEndDate && dateStr > customEndDate) return false;
        return true;
      }
      return true;
    });
  }, [records, timeHorizon, customStartDate, customEndDate]);

  const timeHorizonLabel = useMemo(() => {
    if (timeHorizon === 'today') return 'Today';
    if (timeHorizon === 'this_week') return 'This Week';
    if (timeHorizon === 'this_month') return 'This Month';
    if (timeHorizon === 'custom') return customStartDate && customEndDate ? `${customStartDate} - ${customEndDate}` : 'Custom Range';
    return 'All Time';
  }, [timeHorizon, customStartDate, customEndDate]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return timeFilteredRecords.filter((r) => {
      const matchQ = !q || r.referrer.toLowerCase().includes(q) || r.referred.toLowerCase().includes(q) || r.id.toLowerCase().includes(q);
      return matchQ && (statusFilter === 'All' || r.status === statusFilter) && (methodFilter === 'All' || r.method.toLowerCase() === methodFilter.toLowerCase());
    });
  }, [timeFilteredRecords, searchQuery, statusFilter, methodFilter]);

  const hasActiveFilters = Boolean(searchQuery.trim() !== '' || statusFilter !== 'All' || methodFilter !== 'All' || timeHorizon !== 'all');

  const sortedRows = useMemo(() => {
    if (!sortField) return filteredRows;
    return [...filteredRows].sort((a, b) => {
      const cmp = String(a[sortField] ?? '').localeCompare(String(b[sortField] ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filteredRows, sortField, sortDirection]);

  const totalRows = invalidCustomRange ? 0 : referralMeta.total;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginatedRows = invalidCustomRange ? [] : sortedRows;
  const startItem = totalRows === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, totalRows);

  const showTempToastMsg = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => { setToastMsg(null); toastTimerRef.current = null; }, 3500);
  };

  const actionInFlightRef = useRef<Set<string>>(new Set());

  const handleApprove = async (id: string) => {
    const slot = `approve:${id}`;
    if (actionInFlightRef.current.has(slot)) return;
    actionInFlightRef.current.add(slot);
    try {
      const row = records.find((r) => r.id === id);
      const method = row?.method === 'UPI Cash' ? 'CASH_UPI' : 'FEE_ADJUSTMENT';
      const ok = await approveReferral(id, { method, notes: 'Approved by Branch Manager' });
      if (!ok) return;
      showTempToastMsg(`Referral ${id} approved and bonus credited!`);
    } finally {
      actionInFlightRef.current.delete(slot);
    }
  };

  const handleReverseVoucher = async (row: ReferralRow) => {
    if (!row.latestVoucherId) return;
    const slot = `reverse:${row.latestVoucherId}`;
    if (actionInFlightRef.current.has(slot)) return;
    actionInFlightRef.current.add(slot);
    try {
      const ok = await reverseVoucher(row.id, row.latestVoucherId, 'Reversed by Branch Manager');
      if (!ok) return;
      showTempToastMsg(`Latest payout voucher for referral ${row.id} reversed.`);
    } finally {
      actionInFlightRef.current.delete(slot);
    }
  };

  const handleRenewalApplied = async (updatedRow: ReferralRow): Promise<boolean> => {
    const slot = `renewal:${updatedRow.id}`;
    if (actionInFlightRef.current.has(slot)) return false;
    actionInFlightRef.current.add(slot);
    try {
      const redeemMinor = parseReferralRupeesToMinor(updatedRow.appliedDiscountAmount ?? 0);
      if (redeemMinor <= 0) return false;
      const ok = await approveReferral(updatedRow.id, {
        redeemAmountMinor: redeemMinor,
        method: 'FEE_ADJUSTMENT',
        notes: 'Adjusted in next renewal',
      });
      if (!ok) return false;
      showTempToastMsg(`Referral ${updatedRow.id} bonus applied to ${updatedRow.referrer}'s next renewal!`);
      return true;
    } finally {
      actionInFlightRef.current.delete(slot);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    const { id, referred } = deleteTarget;
    setIsDeleting(true);
    try {
      const ok = await deleteReferral(id);
      if (!ok) return;
      setDeleteTarget(null);
      showTempToastMsg(`Referral record ${id} (${referred}) removed successfully.`);
    } finally {
      setIsDeleting(false);
    }
  };

  // Never fall back to client-side CSV generation when BE denies export (preserves CorePlanCapabilityGuard('exportAccess')).
  const handleExportCsv = async () => {
    const liveExport = await exportManagerReferralBonusCsv({
      search: debouncedSearch || undefined,
      status: statusFilter !== 'All' ? statusFilter : undefined,
      method: methodFilter === 'UPI Cash' ? 'CASH_UPI' : methodFilter === 'Fee Discount' ? 'FEE_ADJUSTMENT' : undefined,
      ...dateRange,
    });
    if (!liveExport.success || !liveExport.data?.csv) {
      toast.error(
        !liveExport.success
          ? resolveSafeReferralErrorMessage(liveExport.message, liveExport.statusCode, liveExport.errorCode, tErrors(resolveReferralErrorKey(liveExport.statusCode, liveExport.errorCode, 'LOAD_FAILED')))
          : 'CSV export returned empty data.',
        { id: 'referral-export-error' },
      );
      return;
    }
    const url = URL.createObjectURL(new Blob([liveExport.data.csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = liveExport.data.filename;
    anchor.hidden = true;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleAddReferral = async (newRow: ReferralRow): Promise<boolean> => {
    const result = await createReferral(newRow);
    if (!result.ok || !result.createdId) return false;
    toast.success(`Referral added for ${newRow.referred}`, { id: 'referral-add-success' });
    showTempToastMsg(`Referral ${result.createdId} created successfully.`);
    return true;
  };

  return (
    <div className="mgr-page">
      <div className="mgr-page-header flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="mgr-page-title text-xl sm:text-2xl font-bold text-primary-text">{tManagerUi('referral_program')}</h1>
          <p className="mgr-page-subtitle text-xs sm:text-sm text-text-secondary mt-1">Track student referrals, approve rewards, and disburse peer invite bonuses.</p>
        </div>
        <div className="mgr-page-actions flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => setIsAddModalOpen(true)} className="mgr-btn-primary inline-flex items-center justify-center gap-2 text-xs min-h-11 px-4 rounded-lg font-semibold w-full sm:w-auto motion-safe:transition-colors">
            <Plus size={16} className="shrink-0 text-on-primary" /><span>Add Referral</span>
          </button>
          <button type="button" onClick={() => { void handleExportCsv(); }} className="mgr-btn mgr-btn-secondary inline-flex items-center justify-center gap-2 text-xs min-h-11 px-4 rounded-lg font-semibold w-full sm:w-auto motion-safe:transition-colors">
            <Download size={16} className="shrink-0 text-primary-text" /><span>Export CSV</span>
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="mb-4 p-3 rounded-xl bg-success-bg border border-border text-success-text text-xs font-semibold flex items-center justify-between gap-2" role="status">
          <span className="flex items-center gap-2"><CheckCircle2 size={16} className="shrink-0" /><span>{toastMsg}</span></span>
          <button type="button" onClick={() => setToastMsg(null)} className="min-h-11 min-w-11 flex items-center justify-center p-1 text-danger-text hover:opacity-80 rounded-lg motion-safe:transition-colors cursor-pointer" aria-label="Dismiss message"><X size={14} className="shrink-0" /></button>
        </div>
      )}

      {isError && (
        <div className="mb-4 p-3 rounded-xl bg-danger-bg border border-border text-danger-text text-xs font-semibold flex items-center justify-between gap-2" role="alert">
          <span>{resolveSafeReferralErrorMessage((error as { message?: unknown } | null)?.message, (error as { status?: number } | null)?.status, (error as { code?: string } | null)?.code, tErrors(resolveReferralErrorKey((error as { status?: number } | null)?.status, (error as { code?: string } | null)?.code, 'LOAD_FAILED')))}</span>
          <button type="button" onClick={() => void refetch()} className="min-h-11 rounded-lg border border-border bg-card px-3 py-1 text-xs font-semibold text-primary-text hover:bg-surface-hover">Retry</button>
        </div>
      )}
      <ManagerMembersReferralBonusTimeHorizonBar timeHorizon={timeHorizon} onChangeTimeHorizon={(h) => { setTimeHorizon(h); setPage(0); }} customStartDate={customStartDate} onCustomStartDateChange={(d) => { setCustomStartDate(d); setPage(0); }} customEndDate={customEndDate} onCustomEndDateChange={(d) => { setCustomEndDate(d); setPage(0); }} activeCount={invalidCustomRange ? 0 : filteredRows.length} />
      <ManagerMembersReferralBonusKpis records={timeFilteredRecords} isError={isError} timeHorizonLabel={timeHorizonLabel} statusFilter={statusFilter} onSelectStatusFilter={(status) => { setStatusFilter(status); setPage(0); }} />
      <ManagerMembersReferralBonusTable
        filteredRows={filteredRows} paginatedRows={paginatedRows} totalRows={totalRows}
        searchQuery={searchQuery} setSearchQuery={(val) => { setSearchQuery(val); setPage(0); }}
        statusFilter={statusFilter} setStatusFilter={(val) => { setStatusFilter(val); setPage(0); }}
        methodFilter={methodFilter} setMethodFilter={(val) => { setMethodFilter(val); setPage(0); }}
        hasActiveFilters={hasActiveFilters} onResetFilters={() => { setSearchQuery(''); setStatusFilter('All'); setMethodFilter('All'); setTimeHorizon('all'); setPage(0); }}
        sortField={sortField} sortDirection={sortDirection} onToggleSort={toggleSort}
        onApprove={(id) => { const row = records.find((r) => r.id === id); if (row) setActionConfirm({ mode: 'approve', row }); }} onApplyToRenewal={setApplyRenewalTarget} onReverseVoucher={(row) => setActionConfirm({ mode: 'reverse', row })}
        onDeleteReferral={(id) => { const t = records.find((r) => r.id === id); if (t) setDeleteTarget(t); }} onExportCsv={() => { void handleExportCsv(); }}
        page={page} pageSize={pageSize} pageCount={pageCount} startItem={startItem} endItem={endItem} onPageChange={setPage} onPageSizeChange={(newSize) => { setPageSize(newSize); setPage(0); }}
      />
      <ManagerMembersReferralBonusAddModal isOpen={isAddModalOpen} tenantScope={tenantScope} onClose={() => setIsAddModalOpen(false)} onAddReferral={handleAddReferral} nextId={`REF-${100 + records.length + 1}`} />
      <ManagerMembersReferralBonusApplyRenewalModal isOpen={Boolean(applyRenewalTarget)} onClose={() => setApplyRenewalTarget(null)} referral={applyRenewalTarget} candidates={renewalCandidates} onApplied={handleRenewalApplied} />
      <ManagerMembersReferralBonusDeleteModal deleteTarget={deleteTarget} isDeleting={isDeleting} onCancel={() => setDeleteTarget(null)} onConfirm={() => { void handleConfirmDelete(); }} />
      <ManagerMembersReferralBonusActionConfirmModal target={actionConfirm} isSubmitting={isConfirmingAction} onCancel={() => setActionConfirm(null)} onConfirm={() => {
        if (!actionConfirm || isConfirmingAction) return;
        setIsConfirmingAction(true);
        const task = actionConfirm.mode === 'reverse' ? handleReverseVoucher(actionConfirm.row) : handleApprove(actionConfirm.row.id);
        void task.finally(() => { setIsConfirmingAction(false); setActionConfirm(null); });
      }} />
    </div>
  );
}
export default ManagerMembersReferralBonusReferralsClient;
