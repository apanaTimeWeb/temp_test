'use client';

import { ButtonLoader, LibraryLoader } from '@/app/frontend_manager/components/ManagerLoader';
import { ManagerCommunicationComplaintsEmptyState } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_empty_states/ManagerCommunicationComplaintsEmptyState';
import '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_styles/ManagerCommunicationComplaintsManager_complaints.css';
import ManagerCommunicationComplaintsAddModal from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsAddModal';
import { ManagerCommunicationComplaintsHeader } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsHeader';
import { ManagerCommunicationComplaintsKpis } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsKpis';
import { ManagerCommunicationComplaintsResolveModal } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsResolveModal';
import {
  ManagerCommunicationComplaintsTable,
  type ComplaintSortField,
} from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsTable';
import { ManagerCommunicationComplaintsStatusBadge } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsStatusBadge';
import { ManagerCommunicationComplaintsToolbar } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsToolbar';
import { ManagerCommunicationComplaintsViewModal } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsViewModal';
import { useManagerComplaintsDialogFocus } from '@/app/frontend_manager/manager_communication/communication_complaints/hooks/ManagerCommunicationComplaintsDialogFocus';
import {
  useManagerCommunicationComplaints,
  useManagerComplaintStatusMutation,
} from '@/app/frontend_manager/manager_communication/communication_complaints/hooks/useManagerCommunicationComplaintsComplaints';
import type { ManagerCommunicationComplaintsMainProps } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsMainTypes';
import type {
  ManagerCommunicationComplaintsComplaint,
  ManagerCommunicationComplaintsComplaintStatus,
} from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import {
  computeComplaintStats,
  exportComplaintsToCsv,
  exportComplaintsToExcel,
  filterComplaintsList,
  formatComplaintCalendarDate,
} from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsExport';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

// RESPONSIBILITY: Render the communication_complaints feature while preserving supported deep-link query state.
export default function ManagerCommunicationComplaintsPage({
  view,
  id,
}: ManagerCommunicationComplaintsMainProps) {
  const tManagerUi = useTranslations('manager.manager_complaints.ui');
  const locale = useLocale();
  const { complaints, isPending, isError, refetch } = useManagerCommunicationComplaints();
  const statusMutation = useManagerComplaintStatusMutation();
  const [tab, setTab] = useState<ManagerCommunicationComplaintsComplaintStatus | 'All'>('All');
  const [viewItem, setViewItem] = useState<ManagerCommunicationComplaintsComplaint | null>(null);
  const [localComplaints, setLocalComplaints] = useState<ManagerCommunicationComplaintsComplaint[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  useEffect(() => () => { if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current); }, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeComplaintDialog = useCallback(() => setViewItem(null), []);
  useManagerComplaintsDialogFocus(dialogRef, closeComplaintDialog, Boolean(viewItem));
  const [expandedDesc, setExpandedDesc] = useState<string[]>([]);
  const [sortField, setSortField] = useState<ComplaintSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [statusOverrides, setStatusOverrides] = useState<Record<string, ManagerCommunicationComplaintsComplaintStatus>>({});
  const [resolveModalComplaint, setResolveModalComplaint] = useState<ManagerCommunicationComplaintsComplaint | null>(null);

  const handleOpenResolveModal = useCallback((complaint: ManagerCommunicationComplaintsComplaint) => {
    setResolveModalComplaint(complaint);
  }, []);

  const handleConfirmResolve = useCallback(
    async (complaintId: string, resolvedNote: string) => {
      try {
        await statusMutation.mutateAsync({ complaintId, status: 'RESOLVED', resolvedNote });
      } catch {
        return;
      }
      setStatusOverrides((prev) => ({ ...prev, [complaintId]: 'Resolved' }));
      setLocalComplaints((prev) =>
        prev.map((c) =>
          c.id === complaintId ? { ...c, status: 'Resolved', resolvedNote, resolvedDate: new Date().toISOString().slice(0, 10), resolvedBy: 'Facility Manager' } : c,
        ),
      );
    },
    [statusMutation],
  );

  const handleStatusChange = useCallback(
    async (cid: string, newStatus: ManagerCommunicationComplaintsComplaintStatus) => {
      try {
        await statusMutation.mutateAsync({ complaintId: cid, status: String(newStatus).toUpperCase().replace(/\s+/g, '_') });
      } catch {
        return;
      }
      setStatusOverrides((prev) => ({ ...prev, [cid]: newStatus }));
      toast.success(`Complaint #${cid} marked as ${newStatus}`, { id: `manager-complaints-status-${cid}` });
    },
    [statusMutation],
  );

  const allComplaints = useMemo(() => {
    const list = [...localComplaints, ...complaints];
    return Object.keys(statusOverrides).length === 0 ? list : list.map((c) => (statusOverrides[c.id] ? { ...c, status: statusOverrides[c.id] } : c));
  }, [localComplaints, complaints, statusOverrides]);

  const stats = useMemo(() => computeComplaintStats(allComplaints), [allComplaints]);

  const filtered = useMemo(
    () => filterComplaintsList(allComplaints, tab, categoryFilter, searchQuery),
    [allComplaints, tab, searchQuery, categoryFilter]
  );

  const hasActiveFilters = Boolean(tab !== 'All' || searchQuery.trim() !== '' || categoryFilter !== 'all');
  const toggleDesc = (complaintId: string) =>
    setExpandedDesc((current) => (current.includes(complaintId) ? current.filter((item) => item !== complaintId) : [...current, complaintId]));

  const renderStatusBadge = useCallback(
    (status: ManagerCommunicationComplaintsComplaintStatus) => (
      <ManagerCommunicationComplaintsStatusBadge status={status} />
    ),
    [],
  );

  const toggleSort = (field: ComplaintSortField) => {
    setPage(0);
    if (sortField === field) { setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc')); return; }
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
    <div className="mc-page space-y-6" data-route-view={view} data-route-id={id}>
      <ManagerCommunicationComplaintsHeader
        toastMessage={toastMessage}
        onDismissToast={() => setToastMessage(null)}
        onPrint={() => window.print()}
        onOpenAddModal={() => setIsAddModalOpen(true)}
      />

      <ManagerCommunicationComplaintsKpis stats={stats} />

      <ManagerCommunicationComplaintsToolbar
        tab={tab}
        setTab={setTab}
        allComplaints={allComplaints}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={() => { setTab('All'); setSearchQuery(''); setCategoryFilter('all'); setPage(0); }}
        onExportCsv={() => { exportComplaintsToCsv(sortedComplaints); toast.success('Complaints list exported to CSV successfully', { id: 'manager-complaints-export-csv' }); }}
        onExportExcel={() => { exportComplaintsToExcel(sortedComplaints); toast.success('Complaints list exported to Excel successfully', { id: 'manager-complaints-export-excel' }); }}
        onPrint={() => window.print()}
        onResetPage={() => setPage(0)}
      />

      <div className="mc-card mc-card--flush">
        {isPending ? (
          <div className="mc-empty flex items-center justify-center p-8" role="status">
            <LibraryLoader size="md" icon="message-square-warning" variant="contra" />
          </div>
        ) : isError ? (
          <div className="mc-empty" role="alert" aria-live="assertive">
            <p className="mc-empty__title">{tManagerUi('unable_to_load_complaints')}</p>
            <button type="button" className="mc-btn-ghost mt-3 inline-flex items-center gap-1.5" onClick={() => refetch()} disabled={isPending}>
              {isPending ? <ButtonLoader icon="message-square-warning" /> : null}
              <span>{tManagerUi('retry')}</span>
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <ManagerCommunicationComplaintsEmptyState className="mc-empty">
            <p className="mc-empty__title">
              {searchQuery ? 'No complaints matching your search query.' : tManagerUi('no_complaints_in_this_view')}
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
            onResolveClick={handleOpenResolveModal}
          />
        )}
      </div>

      {viewItem && (
        <ManagerCommunicationComplaintsViewModal
          viewItem={viewItem}
          dialogRef={dialogRef}
          locale={locale}
          onClose={closeComplaintDialog}
          formatKnownIsoCalendarDate={formatComplaintCalendarDate}
          statusBadge={renderStatusBadge}
          onResolveClick={handleOpenResolveModal}
        />
      )}

      {resolveModalComplaint && (
        <ManagerCommunicationComplaintsResolveModal
          complaint={resolveModalComplaint}
          isOpen={Boolean(resolveModalComplaint)}
          onClose={() => setResolveModalComplaint(null)}
          onConfirmResolve={handleConfirmResolve}
        />
      )}

      <ManagerCommunicationComplaintsAddModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={(newComp) => {
          setLocalComplaints((prev) => [newComp, ...prev]);
          setToastMessage(`Complaint #${newComp.id} lodged successfully.`);
          if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
          toastTimerRef.current = window.setTimeout(() => { setToastMessage(null); toastTimerRef.current = null; }, 4000);
        }}
      />
    </div>
  );
}
