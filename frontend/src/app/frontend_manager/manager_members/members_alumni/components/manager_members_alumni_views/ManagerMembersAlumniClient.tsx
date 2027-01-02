'use client';

// RESPONSIBILITY: Orchestrate the client-side Alumni Directory view and local interactions.
import { ManagerMembersAlumniAddModal } from '@/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_dialogs/ManagerMembersAlumniAddModal';
import { ManagerMembersAlumniLoadingState } from '@/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_states/ManagerMembersAlumniLoadingState';
import {
  ManagerMembersAlumniDeleteModal,
  ManagerMembersAlumniKpiGrid,
} from '@/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_views/ManagerMembersAlumniKpisAndDeleteModal';
import {
  ManagerMembersAlumniTable,
  type AlumniSortField,
} from '@/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_views/ManagerMembersAlumniTable';
import { useManagerMembersAlumniData } from '@/app/frontend_manager/manager_members/members_alumni/hooks/useManagerMembersAlumniData';
import type { MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import {
  fetchAllFilteredAlumniForCsv,
  formatAlumniExportId,
  maskAlumniPhoneForDisplay,
  sanitizeManagerAlumniCsvCell,
} from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniCsv';
import { formatAlumniCurrency, formatAlumniDecimal } from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniDepositSettlement';
import { formatAlumniIstIsoDate, isAlumniActionable4xx, resolveAlumniErrorKey } from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniFormatting';
import { getCurrentUser } from '@/lib/auth';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { AlertTriangle, CheckCircle2, Download, Plus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';

export function ManagerMembersAlumniClient() {
  const tManagerUi = useTranslations('manager.manager_alumni.ui');
  const tErrors = useTranslations('manager.manager_alumni.errors');
  const tenantScope = useMemo(() => {
    const user = getCurrentUser('manager');
    return { tenantId: user?.tenantId ?? null, branchId: user?.branchId ?? null, userId: user?.id ?? null };
  }, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [examFilter, setExamFilter] = useState('All');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [sortField, setSortField] = useState<AlumniSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => window.clearTimeout(t);
  }, [searchQuery]);

  const { records, meta: alumniMeta, summary: alumniSummary, createAlumni, deleteAlumni, isLoading, isError, error, refetch } =
    useManagerMembersAlumniData(tenantScope, {
      page: page + 1,
      limit: pageSize,
      search: debouncedSearch || undefined,
      year: yearFilter !== 'All' ? yearFilter : undefined,
      status: statusFilter !== 'All' ? statusFilter : undefined,
      examStatus: examFilter !== 'All' ? examFilter : undefined,
    });
  const [deleteTarget, setDeleteTarget] = useState<MembersAlumniRow | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [toastNotice, setToastNotice] = useState<{ msg: string; kind: 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showNotice = (msg: string, kind: 'success' | 'error' = 'success') => {
    setToastNotice({ msg, kind });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => { setToastNotice(null); toastTimerRef.current = null; }, 4000);
  };

  const toggleSort = (field: AlumniSortField) => {
    if (sortField === field) {
      if (sortDirection === 'asc') setSortDirection('desc');
      else { setSortField(null); setSortDirection('asc'); }
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredAlumni = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return records.filter((record) => {
      const matchesSearch = q === '' || record.name.toLowerCase().includes(q) || record.exam.toLowerCase().includes(q) || Boolean(record.designation?.toLowerCase().includes(q)) || record.phone.includes(q);
      const matchesYear = yearFilter === 'All' || record.leftDate.startsWith(yearFilter);
      const matchesStatus = statusFilter === 'All' || record.currentStatus === statusFilter;
      const examLower = (record.exam || '').toLowerCase();
      const matchesExam =
        examFilter === 'All' ||
        (examFilter === 'UPSC' && examLower.includes('upsc')) ||
        (examFilter === 'Banking' && (examLower.includes('sbi') || examLower.includes('rbi') || examLower.includes('ibps') || examLower.includes('bank'))) ||
        (examFilter === 'CA' && /\bca\b|chartered/.test(examLower)) ||
        (examFilter === 'PSC' && (examLower.includes('psc') || examLower.includes('ssc'))) ||
        (examFilter === 'Technical' && (examLower.includes('gate') || examLower.includes('neet') || examLower.includes('jee')));
      return matchesSearch && matchesYear && matchesStatus && matchesExam;
    });
  }, [records, searchQuery, yearFilter, statusFilter, examFilter]);

  const yearOptions = useMemo(() => {
    const curYear = new Date().getFullYear();
    const set = new Set<string>([String(curYear), String(curYear - 1), String(curYear - 2)]);
    for (const r of records) {
      const y = /^\d{4}/.exec(r.leftDate ?? '')?.[0];
      if (y) set.add(y);
    }
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [records]);

  const hasActiveFilters = Boolean(searchQuery.trim() !== '' || yearFilter !== 'All' || statusFilter !== 'All' || examFilter !== 'All');

  const sortedAlumni = useMemo(() => {
    if (!sortField) return filteredAlumni;
    return [...filteredAlumni].sort((a, b) => {
      const cmp = String(a[sortField] ?? '').localeCompare(String(b[sortField] ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filteredAlumni, sortField, sortDirection]);

  const totalRows = alumniMeta.total;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginatedAlumni = sortedAlumni;
  const startItem = totalRows === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, totalRows);

  const handleExportCsv = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const result = await fetchAllFilteredAlumniForCsv({
        search: debouncedSearch || undefined,
        year: yearFilter !== 'All' ? yearFilter : undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        examStatus: examFilter !== 'All' ? examFilter : undefined,
      });
      if (!result.ok) {
        const fb = tErrors(resolveAlumniErrorKey(result.statusCode, result.errorCode, 'LOAD_FAILED'));
        showNotice(isAlumniActionable4xx(result.statusCode, result.errorCode) ? resolveSafeApiErrorMessage(result.message, result.statusCode, fb) : fb, 'error');
        return;
      }
      const headers = ['ID', 'Name', 'Phone', 'Exit Date', 'Duration', 'Target Exam / Achievement', 'Designation', 'Deposit Clearance', 'Current Status', 'Testimonial'].map(sanitizeManagerAlumniCsvCell).join(',');
      const rows = result.rows.map((r) => [
        formatAlumniExportId(r), r.name, maskAlumniPhoneForDisplay(r.phone), r.leftDate, r.duration, r.exam, r.designation ?? '',
        r.depositSettlementStatus
          ? `${r.depositSettlementStatus}${r.depositAmount ? ` (${formatAlumniCurrency(r.depositAmount, r.currency || 'INR')})` : ''}`
          : 'Cleared',
        r.currentStatus, r.testimonial ?? '',
      ].map(sanitizeManagerAlumniCsvCell).join(',')).join('\r\n');
      const url = URL.createObjectURL(new Blob([`\uFEFF${headers}\r\n${rows}`], { type: 'text/csv;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `manager_alumni_directory_${formatAlumniIstIsoDate()}.csv`;
      anchor.hidden = true;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showNotice(tManagerUi(result.truncated ? 'exported_csv_truncated_notice' : 'exported_csv_notice'));
    } catch {
      showNotice(tErrors('LOAD_FAILED'), 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleAddAlumni = async (newRecord: MembersAlumniRow): Promise<{ ok: boolean; error?: string }> => {
    const result = await createAlumni(newRecord);
    if (!result.ok) {
      showNotice(result.error || tErrors('CREATE_FAILED'), 'error');
      return result;
    }
    try { window.dispatchEvent(new Event('manager_alumni_created')); } catch { /* noop */ }
    showNotice(tManagerUi('alumni_created_notice', { name: newRecord.name, exam: newRecord.exam }), 'success');
    return result;
  };

  const handleDeleteAlumni = (id: string) => {
    const target = records.find((r) => r.id === id);
    if (target) setDeleteTarget(target);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const { id, name } = deleteTarget;
    const result = await deleteAlumni(id);
    if (!result.ok) {
      showNotice(result.error || tErrors('DELETE_FAILED'), 'error');
      return;
    }
    setDeleteTarget(null);
    try { window.dispatchEvent(new Event('manager_alumni_created')); } catch { /* noop */ }
    showNotice(tManagerUi('alumni_removed_notice', { name }), 'success');
  };

  const kpis = useMemo(() => {
    if (isError) return { successRate: '—', officersPercent: '—', avgTenure: '—' };
    if (alumniSummary) {
      if (alumniSummary.totalCount === 0) return { successRate: '0%', officersPercent: '0%', avgTenure: '0 Mos' };
      return {
        successRate: alumniSummary.successRatePct === null ? '—' : `${alumniSummary.successRatePct}%`,
        officersPercent: `${alumniSummary.officersPct}%`,
        avgTenure: `${formatAlumniDecimal(alumniSummary.avgTenureMonths)} Mos`,
      };
    }
    const total = records.length;
    if (total === 0) return { successRate: '0%', officersPercent: '0%', avgTenure: '0 Mos' };
    const examRecords = records.filter(
      (r) => r.currentStatus !== 'Other' && r.currentStatus.toUpperCase() !== 'OTHER' && (r.exam || '').trim().toLowerCase() !== 'other',
    );
    const cleared = examRecords.filter((r) => r.currentStatus === 'Cleared Exam').length;
    const successRate = examRecords.length === 0 ? '—' : `${Math.round((cleared / examRecords.length) * 100)}%`;
    const officers = records.filter((r) => /ias|ips|irs|ssc|bank|officer|rbi|inspector|govt|psu/i.test(r.designation || '') || /upsc|ssc|banking|state psc/i.test(r.exam || '')).length;
    let totalMonths = 0;
    records.forEach((r) => {
      const m = /(\d+)\s*(month|yr|year)/i.exec(r.duration);
      totalMonths += m && m[1] && m[2] ? (m[2].toLowerCase().startsWith('y') ? parseInt(m[1], 10) * 12 : parseInt(m[1], 10)) : 12;
    });
    return { successRate, officersPercent: `${Math.round((officers / total) * 100)}%`, avgTenure: `${formatAlumniDecimal(totalMonths / total)} Mos` };
  }, [alumniSummary, records, isError]);

  if (isLoading && records.length === 0) {
    return <ManagerMembersAlumniLoadingState />;
  }

  return (
    <div className="mgr-page">
      {isError && (
        <div role="alert" className="mb-4 p-3 rounded-xl border border-danger bg-danger-bg text-danger-text flex items-center justify-between gap-3 text-xs">
          <span>{error || tErrors('LOAD_FAILED')}</span>
          <button type="button" onClick={() => void refetch()} className="mgr-btn-ghost mgr-btn-sm min-h-11">
            {tErrors('RETRY')}
          </button>
        </div>
      )}
      <div className="mgr-page-header flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="mgr-page-title text-xl sm:text-2xl font-bold text-text-primary">{tManagerUi('alumni_directory')}</h1>
          <p className="mgr-page-subtitle text-xs sm:text-sm text-text-secondary mt-1">{tManagerUi('alumni_page_subtitle')}</p>
        </div>
        <div className="mgr-page-actions flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => setIsAddModalOpen(true)} className="mgr-btn-primary inline-flex min-h-11 items-center justify-center gap-2 text-xs px-4 rounded-lg font-semibold w-full sm:w-auto motion-safe:transition-colors">
            <Plus size={16} className="shrink-0 text-on-primary" aria-hidden="true" /><span>{tManagerUi('add_alumni_label')}</span>
          </button>
          <button type="button" onClick={() => void handleExportCsv()} disabled={isExporting} className="mgr-btn mgr-btn-secondary inline-flex min-h-11 items-center justify-center gap-2 text-xs px-4 rounded-lg font-semibold w-full sm:w-auto motion-safe:transition-colors disabled:opacity-60">
            <Download size={16} className="shrink-0 text-primary-text" aria-hidden="true" /><span>{tManagerUi('export_csv_label')}</span>
          </button>
        </div>
      </div>

      {toastNotice && (
        <div
          className={`mb-4 p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${toastNotice.kind === 'error' ? 'bg-danger-bg border-danger text-danger-text' : 'bg-success-bg border-success text-success-text'}`}
          role={toastNotice.kind === 'error' ? 'alert' : 'status'}
          aria-live={toastNotice.kind === 'error' ? 'assertive' : 'polite'}
        >
          <span className="flex items-center gap-2">
            {toastNotice.kind === 'error'
              ? <AlertTriangle size={16} className="text-danger-text shrink-0" aria-hidden="true" />
              : <CheckCircle2 size={16} className="text-success-text shrink-0" aria-hidden="true" />}
            <span>{toastNotice.msg}</span>
          </span>
          <button type="button" onClick={() => setToastNotice(null)} className={`inline-flex min-h-11 min-w-11 items-center justify-center hover:opacity-80 rounded-lg motion-safe:transition-colors cursor-pointer ${toastNotice.kind === 'error' ? 'text-danger-text' : 'text-success-text'}`} aria-label={tManagerUi('dismiss_message_label')}>
            <X size={14} className="shrink-0" aria-hidden="true" />
          </button>
        </div>
      )}

      <ManagerMembersAlumniKpiGrid totalCount={Math.max(alumniMeta.total, records.length)} kpis={kpis} />

      <ManagerMembersAlumniTable
        filteredAlumni={filteredAlumni} paginatedAlumni={paginatedAlumni} totalRows={totalRows}
        searchQuery={searchQuery} setSearchQuery={(val) => { setSearchQuery(val); setPage(0); }}
        yearFilter={yearFilter} setYearFilter={(val) => { setYearFilter(val); setPage(0); }}
        yearOptions={yearOptions}
        examFilter={examFilter} setExamFilter={(val) => { setExamFilter(val); setPage(0); }}
        statusFilter={statusFilter} setStatusFilter={(val) => { setStatusFilter(val); setPage(0); }}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={() => { setSearchQuery(''); setYearFilter('All'); setExamFilter('All'); setStatusFilter('All'); setPage(0); }}
        sortField={sortField} sortDirection={sortDirection} onToggleSort={toggleSort}
        page={page} pageSize={pageSize} pageCount={pageCount} startItem={startItem} endItem={endItem}
        onPageChange={setPage} onPageSizeChange={(newSize) => { setPageSize(newSize); setPage(0); }} onDeleteAlumni={handleDeleteAlumni}
      />

      <ManagerMembersAlumniAddModal isOpen={isAddModalOpen} tenantScope={tenantScope} onClose={() => setIsAddModalOpen(false)} onAdd={handleAddAlumni} />
      <ManagerMembersAlumniDeleteModal deleteTarget={deleteTarget} onCancel={() => setDeleteTarget(null)} onConfirm={handleConfirmDelete} />
    </div>
  );
}

export default ManagerMembersAlumniClient;
