'use client';
// RESPONSIBILITY: Render the canonical group-admission feature view with incoming route context.
// DATA FLOW: Next.js route page -> Main -> GroupPage.
import { ManagerMembersGroupAdmissionBulkModal } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_dialogs/ManagerMembersGroupAdmissionBulkModal';
import { ManagerMembersGroupAdmissionDetailModal } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_dialogs/ManagerMembersGroupAdmissionDetailModal';
import { ManagerMembersGroupAdmissionManualModal, type GroupStudentEntry } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionManualModal';
import { ManagerMembersGroupAdmissionLoadingState } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_states/ManagerMembersGroupAdmissionLoadingState';
import {
  ManagerMembersGroupAdmissionRecentGroupsTable,
  type GroupSortField,
} from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_tables/ManagerMembersGroupAdmissionRecentGroupsTable';
import { MANAGER_MEMBERS_GROUP_ADMISSION_ROUTES } from '@/app/frontend_manager/manager_members/members_group_admission/config/manager_members_group_admission.url_config';
import type { GroupBatchSubmitMeta } from '@/app/frontend_manager/manager_members/members_group_admission/hooks/useManagerMembersGroupAdmissionData';
import { useManagerMembersGroupAdmissionData } from '@/app/frontend_manager/manager_members/members_group_admission/hooks/useManagerMembersGroupAdmissionData';
import type { ManagerMembersGroupAdmissionGroupPageRouteProps } from '@/app/frontend_manager/manager_members/members_group_admission/types/ManagerMembersGroupAdmissionComponentTypes';
import { sanitizeManagerGroupAdmissionCsvCell } from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionCsv';
import { Download, FileSpreadsheet, Plus, Upload, Users2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export default function ManagerMembersGroupAdmissionGroupPage(_routeQuery: ManagerMembersGroupAdmissionGroupPageRouteProps) {
  const tManagerUi = useTranslations('manager.manager_group_admission.ui');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [sortField, setSortField] = useState<GroupSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => window.clearTimeout(t);
  }, [searchQuery]);
  const { recentGroups, meta: batchMeta, admissionOptions, submitManualBatch, refreshAll, isLoading, isError, error, isSubmitting } =
    useManagerMembersGroupAdmissionData({ branchId: null }, { page: page + 1, limit: pageSize, search: debouncedSearch || undefined });
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);

  const toggleSort = (field: GroupSortField) => {
    if (sortField === field) {
      if (sortDirection === 'asc') setSortDirection('desc');
      else {
        setSortField(null);
        setSortDirection('asc');
      }
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || q === debouncedSearch.toLowerCase()) return recentGroups;
    return recentGroups.filter(
      (g) => g.batchId.toLowerCase().includes(q) || g.batchName.toLowerCase().includes(q) || g.shift.toLowerCase().includes(q)
    );
  }, [recentGroups, searchQuery, debouncedSearch]);

  const sortedGroups = useMemo(() => {
    if (!sortField) return filteredGroups;
    return [...filteredGroups].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      const cmp = typeof aVal === 'number' && typeof bVal === 'number'
        ? aVal - bVal
        : String(aVal ?? '').localeCompare(String(bVal ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filteredGroups, sortField, sortDirection]);

  const totalRows = batchMeta.total;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginatedGroups = sortedGroups;
  const startItem = totalRows === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, totalRows);

  const downloadTemplate = () => {
    const livePlans = admissionOptions?.plans ?? [];
    const liveShifts = admissionOptions?.shifts ?? [];
    const plan1 = livePlans[0]?.name ?? 'Monthly Plan';
    const plan2 = livePlans[1]?.name ?? plan1;
    const shift1 = liveShifts[0]?.name ?? 'Morning Shift';
    const shift2 = liveShifts[1]?.name ?? shift1;
    const headers = ['Name', 'Phone', 'Email', 'Plan', 'Shift'].map(sanitizeManagerGroupAdmissionCsvCell).join(',');
    const sampleRow1 = ['Student One', '9000000001', 'student1@example.invalid', plan1, shift1].map(sanitizeManagerGroupAdmissionCsvCell).join(',');
    const sampleRow2 = ['Student Two', '9000000002', 'student2@example.invalid', plan2, shift2].map(sanitizeManagerGroupAdmissionCsvCell).join(',');
    const csv = `\uFEFF${headers}\n${sampleRow1}\n${sampleRow2}\n`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'manager_group_admission_template.csv';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success('Sample CSV template downloaded successfully.', { id: 'group-csv-template' });
  };

  const handleBulkConfirmBatch = async (confirmedBatchName: string, students: GroupStudentEntry[], meta?: GroupBatchSubmitMeta): Promise<boolean> => {
    const ok = await submitManualBatch(confirmedBatchName, students, meta);
    if (ok) setShowBulkModal(false);
    return ok;
  };

  const handleManualConfirm = async (confirmedBatchName: string, students: GroupStudentEntry[], meta?: GroupBatchSubmitMeta) => {
    const ok = await submitManualBatch(confirmedBatchName, students, meta);
    if (ok) setShowManualModal(false);
  };

  if (isLoading && recentGroups.length === 0) {
    return <ManagerMembersGroupAdmissionLoadingState />;
  }

  return (
    <div
      className="mgr-page"
      data-route-view={_routeQuery.view}
      data-route-id={_routeQuery.id}
    >
      {isError && (
        <div role="alert" className="mb-4 p-3 rounded-xl border border-danger bg-danger-bg text-danger-text flex items-center justify-between gap-3 text-xs">
          <span>{error || 'Unable to load group admission data from server.'}</span>
          <button type="button" onClick={() => void refreshAll()} className="mgr-btn-ghost mgr-btn-sm min-h-11">
            {tManagerUi('retry')}
          </button>
        </div>
      )}
      <div className="mgr-page-header flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link href={MANAGER_MEMBERS_GROUP_ADMISSION_ROUTES.LIST} className="mgr-back-link">
            {tManagerUi('back_to_students')}
          </Link>
          <h1 className="mgr-page-title">{tManagerUi('group_admission')}</h1>
          <p className="mgr-page-subtitle">Batch admission for study groups, coaching batches, and institution groups with special group pricing.</p>
        </div>
        <div className="mgr-page-actions flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <button type="button" className="mgr-btn-ghost min-h-11 flex items-center justify-center gap-2 flex-1 sm:flex-initial" onClick={downloadTemplate}>
            <Download size={16} className="text-primary-text shrink-0" />
            <span>{tManagerUi('download_csv_template')}</span>
          </button>
          <button type="button" onClick={() => setShowManualModal(true)} className="mgr-btn-primary min-h-11 flex items-center justify-center gap-2 flex-1 sm:flex-initial">
            <Plus size={16} className="text-on-primary shrink-0" />
            <span>New Group Admission</span>
          </button>
        </div>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* Bulk Upload Card */}
        <div className="mgr-card p-4 sm:p-6 flex flex-col items-center justify-center text-center gap-4 border-dashed border-2 border-primary bg-floating hover:border-primary motion-safe:transition-all">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-primary-subtle flex items-center justify-center text-primary-text mb-1">
            <Upload size={28} className="text-primary-text" />
          </div>
          <div>
            <h3 className="text-primary-text font-bold text-base sm:text-lg mb-1">{tManagerUi('bulk_upload_excel_csv')}</h3>
            <p className="text-text-secondary text-xs sm:text-sm max-w-sm">Upload bulk student records in CSV format (.csv, max 2 MB, up to 100 members) to register multiple candidates at once.</p>
          </div>
          <button type="button" onClick={() => setShowBulkModal(true)} className="mgr-btn-primary min-h-11 mt-2 flex items-center justify-center gap-2 w-full sm:w-auto">
            <FileSpreadsheet size={16} className="text-on-primary shrink-0" />
            <span>Upload CSV File</span>
          </button>
        </div>

        {/* Manual Group Entry Card */}
        <div className="mgr-card p-4 sm:p-6 flex flex-col items-center justify-center text-center gap-4 border-dashed border-2 border-border bg-floating hover:border-success motion-safe:transition-all">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-success-bg flex items-center justify-center text-success-text mb-1">
            <Users2 size={28} className="text-success-text" />
          </div>
          <div>
            <h3 className="text-primary-text font-bold text-base sm:text-lg mb-1">{tManagerUi('manual_group_entry')}</h3>
            <p className="text-text-secondary text-xs sm:text-sm max-w-sm">Enter student details manually in an interactive batch spreadsheet and register together.</p>
          </div>
          <button type="button" onClick={() => setShowManualModal(true)} className="mgr-btn-primary min-h-11 mt-2 flex items-center justify-center gap-2 w-full sm:w-auto">
            <Plus size={16} className="text-on-primary shrink-0" />
            <span>Start Manual Entry</span>
          </button>
        </div>
      </div>

      {/* Recent Group Admissions Table */}
      <ManagerMembersGroupAdmissionRecentGroupsTable
        recentGroups={recentGroups}
        paginatedGroups={paginatedGroups}
        filteredGroups={filteredGroups}
        searchQuery={searchQuery}
        setSearchQuery={(val) => {
          setSearchQuery(val);
          setPage(0);
        }}
        sortField={sortField}
        sortDirection={sortDirection}
        onToggleSort={toggleSort}
        totalRows={totalRows}
        effectivePage={effectivePage}
        pageCount={pageCount}
        pageSize={pageSize}
        startItem={startItem}
        endItem={endItem}
        onPageChange={setPage}
        onPageSizeChange={(newSize) => {
          setPageSize(newSize);
          setPage(0);
        }}
        onSelectBatch={(batchId) => setSelectedBatchId(batchId)}
      />

      {/* Batch Detail Modal */}
      <ManagerMembersGroupAdmissionDetailModal
        batchId={selectedBatchId}
        onClose={() => setSelectedBatchId(null)}
      />

      {/* Bulk Upload Modal */}
      <ManagerMembersGroupAdmissionBulkModal
        isOpen={showBulkModal}
        onClose={() => setShowBulkModal(false)}
        recentGroupsCount={recentGroups.length}
        admissionOptions={admissionOptions}
        onConfirmBatch={handleBulkConfirmBatch}
      />

      {/* Manual Group Entry Modal */}
      <ManagerMembersGroupAdmissionManualModal
        isOpen={showManualModal}
        onClose={() => setShowManualModal(false)}
        onConfirm={handleManualConfirm}
        admissionOptions={admissionOptions}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
