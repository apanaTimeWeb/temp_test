'use client';
// RESPONSIBILITY: Top-level complaints workspace coordinating scoped TanStack queries, debounced filters, exports, and modals.

import { ManagerCommunicationComplaintsEmptyState } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_empty_states/ManagerCommunicationComplaintsEmptyState';
import { ManagerCommunicationComplaintsLoadingState } from '@/app/frontend_manager/manager_communication/communication_complaints/components/ManagerCommunicationComplaintsLoadingState';
import ManagerCommunicationComplaintsAddModal from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsAddModal';
import { ManagerCommunicationComplaintsHeader } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsHeader';
import { ManagerCommunicationComplaintsKpis } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsKpis';
import { ManagerCommunicationComplaintsResolveModal } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsResolveModal';
import { ManagerCommunicationComplaintsSectionErrorBoundary } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsSectionErrorBoundary';
import { ManagerCommunicationComplaintsStatusBadge } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsStatusBadge';
import {
  ManagerCommunicationComplaintsTable,
  type ComplaintSortField,
} from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsTable';
import { ManagerCommunicationComplaintsToolbar } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsToolbar';
import { ManagerCommunicationComplaintsEscalateConfirmModal } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsEscalateConfirmModal';
import { ManagerCommunicationComplaintsViewModal } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsViewModal';
import {
  MANAGER_COMMUNICATION_COMPLAINTS_LIMITS,
  MANAGER_COMPLAINT_STATUS_TO_BACKEND,
} from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import { useManagerComplaintsDialogFocus } from '@/app/frontend_manager/manager_communication/communication_complaints/hooks/ManagerCommunicationComplaintsDialogFocus';
import {
  useManagerCommunicationComplaints,
  useManagerComplaintStatusMutation,
  useManagerCreateComplaintMutation,
} from '@/app/frontend_manager/manager_communication/communication_complaints/hooks/useManagerCommunicationComplaintsComplaints';
import { useManagerCommunicationComplaintsDebounce } from '@/app/frontend_manager/manager_communication/communication_complaints/hooks/useManagerCommunicationComplaintsDebounce';
import type { ManagerCommunicationComplaintsMainProps } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsMainTypes';
import type {
  CreateManagerComplaintPayload,
  ManagerCommunicationComplaintsComplaint,
  ManagerCommunicationComplaintsComplaintStatus,
} from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import {
  exportComplaintsToCsv,
  exportComplaintsToExcel,
} from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsExport';
import {
  computeComplaintStats,
  filterComplaintsList,
  formatComplaintCalendarDate,
} from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsHelpers';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export default function ManagerCommunicationComplaintsPage({
  view,
  id,
}: ManagerCommunicationComplaintsMainProps) {
  const tUi = useTranslations('manager.manager_complaints.ui');
  const tErrors = useTranslations('manager.manager_complaints.errors');
  const locale = useLocale();

  const [tab, setTab] = useState<ManagerCommunicationComplaintsComplaintStatus | 'All'>('All');
  const [viewItem, setViewItem] = useState<ManagerCommunicationComplaintsComplaint | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  useEffect(() => () => { if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current); }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useManagerCommunicationComplaintsDebounce(
    searchQuery,
    MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.DEBOUNCE_MS,
  );
  const [categoryFilter, setCategoryFilter] = useState('all');
  const serverFilters = useMemo(
    () => ({
      ...(tab !== 'All' ? { status: MANAGER_COMPLAINT_STATUS_TO_BACKEND[tab] } : {}),
      ...(categoryFilter !== 'all' ? { category: categoryFilter } : {}),
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
    }),
    [tab, categoryFilter, debouncedSearch],
  );
  const { complaints, kpis, isTruncated, totalServerCount, isPending, isError, errorKey, errorMessage, refetch } =
    useManagerCommunicationComplaints(undefined, serverFilters);
  const statusMutation = useManagerComplaintStatusMutation();
  const createMutation = useManagerCreateComplaintMutation();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [expandedDesc, setExpandedDesc] = useState<string[]>([]);
  const [sortField, setSortField] = useState<ComplaintSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [resolveModalComplaint, setResolveModalComplaint] = useState<ManagerCommunicationComplaintsComplaint | null>(null);
  const [escalateConfirmTarget, setEscalateConfirmTarget] = useState<ManagerCommunicationComplaintsComplaint | null>(null);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeComplaintDialog = useCallback(() => setViewItem(null), []);
  useManagerComplaintsDialogFocus(dialogRef, closeComplaintDialog, Boolean(viewItem));

  const handleConfirmResolve = useCallback(async (complaintId: string, resolvedNote: string, shouldSendWhatsApp: boolean): Promise<boolean> => {
    try { await statusMutation.mutateAsync({ complaintId, status: 'RESOLVED', resolvedNote, notifyStudent: shouldSendWhatsApp, expectedRevision: resolveModalComplaint?.revision }); return true; } catch { return false; }
  }, [statusMutation, resolveModalComplaint?.revision]);

  const handleStatusChange = useCallback(async (cid: string, newStatus: ManagerCommunicationComplaintsComplaintStatus) => {
    const target = complaints.find((c) => c.id === cid);
    try { await statusMutation.mutateAsync({ complaintId: cid, status: MANAGER_COMPLAINT_STATUS_TO_BACKEND[newStatus], expectedRevision: target?.revision }); } catch { return; }
    toast.success(target?.status === 'Resolved' && newStatus === 'Open' ? tUi('toast_reopened', { id: cid }) : tUi('toast_status_updated', { id: cid, status: newStatus }), { id: `manager-complaints-status-${cid}` });
  }, [complaints, statusMutation, tUi]);

  const handleEscalateHq = useCallback((complaint: ManagerCommunicationComplaintsComplaint) => {
    setEscalateConfirmTarget(complaint);
  }, []);
  const handleConfirmEscalateHq = useCallback(async () => {
    if (!escalateConfirmTarget) return;
    const target = escalateConfirmTarget;
    try { await statusMutation.mutateAsync({ complaintId: target.id, status: 'IN_PROGRESS', escalateToHq: true, expectedRevision: target.revision }); } catch { setEscalateConfirmTarget(null); return; }
    setEscalateConfirmTarget(null);
    toast.success(tUi('toast_escalated_hq', { id: target.id }), { id: `manager-complaints-escalate-${target.id}` });
  }, [escalateConfirmTarget, statusMutation, tUi]);

  const handleAddComplaint = useCallback(async (payload: CreateManagerComplaintPayload): Promise<boolean> => {
    try {
      await createMutation.mutateAsync(payload);
      setToastMessage(tUi('banner_complaint_saved'));
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => { setToastMessage(null); toastTimerRef.current = null; }, 4000);
      return true;
    } catch { return false; }
  }, [createMutation, tUi]);

  const stats = useMemo(() => {
    if (!kpis) return computeComplaintStats(complaints);
    return { total: kpis.totalCount, openCount: kpis.openCount, inProgressCount: kpis.inProgressCount, resolvedCount: kpis.resolvedCount, resolutionRate: kpis.totalCount > 0 ? Math.round((kpis.resolvedCount / kpis.totalCount) * 100) : 0 };
  }, [kpis, complaints]);
  const filtered = useMemo(
    () => filterComplaintsList(complaints, tab, categoryFilter, debouncedSearch),
    [complaints, tab, debouncedSearch, categoryFilter],
  );
  const hasActiveFilters = Boolean(tab !== 'All' || searchQuery.trim() !== '' || categoryFilter !== 'all');
  const toggleDesc = (complaintId: string) =>
    setExpandedDesc((cur) => (cur.includes(complaintId) ? cur.filter((x) => x !== complaintId) : [...cur, complaintId]));
  const renderStatusBadge = useCallback(
    (status: ManagerCommunicationComplaintsComplaintStatus) => (
      <ManagerCommunicationComplaintsStatusBadge status={status} />
    ),
    [],
  );

  const toggleSort = (field: ComplaintSortField) => {
    setPage(0);
    if (sortField === field) { setSortDirection((p) => (p === 'asc' ? 'desc' : 'asc')); return; }
    setSortField(field);
    setSortDirection('asc');
  };

  const sortedComplaints = useMemo(() => {
    if (!sortField) return filtered;
    return [...filtered].sort((a, b) => {
      const cmp = String(a[sortField] ?? '').localeCompare(String(b[sortField] ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortField, sortDirection]);

  const totalRows = sortedComplaints.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginated = sortedComplaints.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);

  return (
    <div className="p-4 sm:p-6 min-h-screen bg-page space-y-6" data-route-view={view} data-route-id={id}>
      <ManagerCommunicationComplaintsHeader
        toastMessage={toastMessage}
        onDismissToast={() => setToastMessage(null)}
        onPrint={() => window.print()}
        onOpenAddModal={() => setIsAddModalOpen(true)}
      />

      <ManagerCommunicationComplaintsSectionErrorBoundary
        sectionName="kpis-and-list"
        title={tErrors('MODULE_ERROR')}
        body={tErrors('GENERIC_BODY')}
        retryLabel={tErrors('RETRY')}
      >
        <ManagerCommunicationComplaintsKpis stats={stats} isPending={isPending} isError={isError} />

        {isTruncated && (
          <div role="status" className="rounded-xl border border-warning bg-warning-bg px-4 py-2.5 text-xs font-semibold text-warning-text">
            {tUi('truncated_list_notice', { shown: complaints.length, total: totalServerCount })}
          </div>
        )}

        <ManagerCommunicationComplaintsToolbar
          tab={tab}
          setTab={setTab}
          allComplaints={complaints}
          kpisCounts={kpis ? stats : null}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={() => { setTab('All'); setSearchQuery(''); setCategoryFilter('all'); setPage(0); }}
          onExportCsv={() => { exportComplaintsToCsv(sortedComplaints); toast.success(tUi('toast_csv_exported'), { id: 'manager-complaints-export-csv' }); }}
          onExportExcel={() => { exportComplaintsToExcel(sortedComplaints); toast.success(tUi('toast_excel_exported'), { id: 'manager-complaints-export-excel' }); }}
          onResetPage={() => setPage(0)}
        />

        {isError && complaints.length > 0 && (
          <div role="alert" className="rounded-2xl border border-danger bg-danger-bg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs font-semibold text-danger-text">{errorMessage || tErrors(errorKey ?? 'LOAD_FAILED')}</span>
            <button type="button" className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-xl border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer" onClick={() => void refetch()}>
              {tErrors('RETRY')}
            </button>
          </div>
        )}

        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          {isPending ? (
            <div className="p-4"><ManagerCommunicationComplaintsLoadingState /></div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 gap-3 text-center" role="alert" aria-live="assertive">
              <p className="text-base font-semibold text-text-secondary">{errorMessage || tErrors(errorKey ?? 'LOAD_FAILED')}</p>
              <button
                type="button"
                className="mt-3 inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl text-xs font-medium text-text-primary bg-transparent border border-border hover:bg-surface-hover cursor-pointer"
                onClick={() => void refetch()}
              >
                {tErrors('RETRY')}
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <ManagerCommunicationComplaintsEmptyState className="flex flex-col items-center justify-center py-16 px-6 gap-3 text-center">
              <p className="text-base font-semibold text-text-secondary">
                {searchQuery ? tUi('no_search_matches') : tUi('no_complaints_in_this_view')}
              </p>
            </ManagerCommunicationComplaintsEmptyState>
          ) : (
            <ManagerCommunicationComplaintsTable
              paginated={paginated}
              totalRows={totalRows}
              startItem={totalRows === 0 ? 0 : effectivePage * pageSize + 1}
              endItem={Math.min((effectivePage + 1) * pageSize, totalRows)}
              effectivePage={effectivePage}
              pageCount={pageCount}
              pageSize={pageSize}
              setPageSize={setPageSize}
              setPage={setPage}
              expandedDesc={expandedDesc}
              toggleDesc={toggleDesc}
              statusBadge={renderStatusBadge}
              formatDate={(val) => formatComplaintCalendarDate(val, locale)}
              onViewItem={setViewItem}
              sortField={sortField}
              sortDirection={sortDirection}
              toggleSort={toggleSort}
              onStatusChange={handleStatusChange}
              onResolveClick={setResolveModalComplaint}
              onEscalateHq={handleEscalateHq}
            />
          )}
        </div>
      </ManagerCommunicationComplaintsSectionErrorBoundary>

      {viewItem && <ManagerCommunicationComplaintsViewModal viewItem={viewItem} dialogRef={dialogRef} locale={locale} onClose={closeComplaintDialog} formatKnownIsoCalendarDate={formatComplaintCalendarDate} statusBadge={renderStatusBadge} onResolveClick={setResolveModalComplaint} onStatusChange={handleStatusChange} onEscalateHq={handleEscalateHq} />}
      {resolveModalComplaint && <ManagerCommunicationComplaintsResolveModal complaint={resolveModalComplaint} isOpen={Boolean(resolveModalComplaint)} isSubmitting={statusMutation.isPending} onClose={() => setResolveModalComplaint(null)} onConfirmResolve={handleConfirmResolve} />}
      <ManagerCommunicationComplaintsEscalateConfirmModal target={escalateConfirmTarget} isSubmitting={statusMutation.isPending} onCancel={() => setEscalateConfirmTarget(null)} onConfirm={() => void handleConfirmEscalateHq()} />
      <ManagerCommunicationComplaintsAddModal isOpen={isAddModalOpen} isSubmitting={createMutation.isPending} onClose={() => setIsAddModalOpen(false)} onSubmit={handleAddComplaint} />
    </div>
  );
}
