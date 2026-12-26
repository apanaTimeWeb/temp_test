'use client';
// Responsibility: AdminCommunicationComplaintsPage component owned by admin_communication; responsibility folder: admin_communication_components_views.

import AdminCommunicationComplaintDetailModal from '@/app/frontend_admin/admin_communication/communication_complaints/components/AdminCommunicationComplaintDetailModal';
import { AdminCommunicationComplaintsBranchBar } from '@/app/frontend_admin/admin_communication/communication_complaints/components/AdminCommunicationComplaintsBranchBar';
import AdminCommunicationComplaintAddModal from '@/app/frontend_admin/admin_communication/communication_complaints/components/AdminCommunicationComplaintsComplaintAddModal';
import { AdminCommunicationComplaintsKpiGrid } from '@/app/frontend_admin/admin_communication/communication_complaints/components/AdminCommunicationComplaintsKpiGrid';
import { AdminCommunicationComplaintsTable } from '@/app/frontend_admin/admin_communication/communication_complaints/components/AdminCommunicationComplaintsTable';
import { ADMIN_COMMUNICATION_COMPLAINT_STATUS, getAdminCommunicationComplaintStatus } from '@/app/frontend_admin/admin_communication/communication_complaints/constants/admin_communication_complaints.constants';
import { resolveAdminCommunicationComplaintsErrorMessage } from '@/app/frontend_admin/admin_communication/communication_complaints/utils/resolveAdminCommunicationComplaintsErrorMessage';
import { getCurrentUser } from '@/lib/auth';
import { useAdminCommunicationComplaintsMutations } from '@/app/frontend_admin/admin_communication/communication_complaints/hooks/useAdminCommunicationComplaintsMutations';
import useAdminCommunicationComplaintsQuery from '@/app/frontend_admin/admin_communication/communication_complaints/hooks/useAdminCommunicationComplaintsQuery';
import { createAdminCommunicationComplaintSchema, type AdminCommunicationComplaintFormValues } from '@/app/frontend_admin/admin_communication/communication_complaints/schemas/AdminCommunicationComplaintsSchema';
import type { CStatus, Complaint } from '@/app/frontend_admin/admin_communication/communication_complaints/types/AdminCommunicationComplaintsComponentTypes';
import {
  exportComplaintsCsv,
  exportComplaintsExcel,
  printComplaintsReport,
} from '@/app/frontend_admin/admin_communication/communication_complaints/utils/adminCommunicationComplaintsFiles';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { displayValue } from '@/lib/display_value';
import { zodResolver } from '@hookform/resolvers/zod';
import { format, isValid, parseISO } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';
import { AlertTriangle, MessageSquare, Plus, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

const TABS: (CStatus | 'All')[] = [
  'All',
  ADMIN_COMMUNICATION_COMPLAINT_STATUS.OPEN,
  ADMIN_COMMUNICATION_COMPLAINT_STATUS.IN_PROGRESS,
  ADMIN_COMMUNICATION_COMPLAINT_STATUS.RESOLVED,
];

export function AdminCommunicationComplaintsPage() {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const locale = useLocale();
  const dateFnsLocale = locale === 'hi' ? hi : enUS;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { branches, selectedBranch, isAllBranches } = useAdminBranch();

  const formatComplaintDate = (value: string) => {
    if (!value || value === '—') return '—';
    const parsed = parseISO(value);
    return isValid(parsed) ? format(parsed, 'PP', { locale: dateFnsLocale }) : '—';
  };

  const rawTab = searchParams.get('tab') as CStatus | 'All' | null;
  const rawPrio = (searchParams.get('priority') ?? 'all').toUpperCase();
  const initPrio = (['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(rawPrio) ? rawPrio : 'all') as 'all' | 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  const [tab, setTab] = useState<CStatus | 'All'>(rawTab && TABS.includes(rawTab) ? rawTab : 'All');
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>(initPrio);
  const [hqEscalatedOnly, setHqEscalatedOnly] = useState(searchParams.get('hq') === '1');
  const lastUrlQueryRef = useRef<string>(searchParams.toString());
  const currentUser = getCurrentUser('admin');
  const branchScope = useMemo(() => ({ role: currentUser?.role ?? 'admin', libraryId: (selectedBranch as { libraryId?: string } | null)?.libraryId ?? currentUser?.libraryId ?? null, branchId: !isAllBranches && selectedBranch?.id ? selectedBranch.id : null, userId: currentUser?.userId ?? null }), [selectedBranch, isAllBranches, currentUser?.role, currentUser?.libraryId, currentUser?.userId]);
  // Fetch unfiltered statuses so KPI cards & tab counters stay accurate when switching status tabs.
  const complaintsQuery = useAdminCommunicationComplaintsQuery(true, branchScope, { status: 'All', search: debouncedSearch });
  const { createComplaint, updateComplaintStatus, isMutating } = useAdminCommunicationComplaintsMutations();

  const complaints = useMemo<Complaint[]>(() => (complaintsQuery.data ?? []).map((c) => {
    const dt = new Date(c.createdAt);
    return {
      id: String(c.id), branchId: c.branchId, title: c.subject, student: c.anonymous ? t('COMPLAINT_ANONYMOUS') : (c.studentName ?? c.studentPhone ?? '—'), description: c.description,
      status: getAdminCommunicationComplaintStatus(c.status), date: Number.isNaN(dt.getTime()) ? c.createdAt.slice(0, 10) : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(dt),
      resolvedBy: c.resolvedBy ?? '—', resolvedDate: c.resolvedDate ?? '—', resolvedNote: c.resolvedNote ?? '',
      branchName: c.branchName ?? undefined, seatNumber: c.seatNumber ?? undefined, studentPhone: c.studentPhone ?? undefined, category: c.category ?? undefined,
      priority: c.priority === 'URGENT' || c.priority === 'HIGH' || c.priority === 'MEDIUM' || c.priority === 'LOW' ? c.priority : undefined,
      isEscalatedToHq: Boolean(c.isEscalatedToHq),
    };
  }), [complaintsQuery.data, t]);
  const [showAdd, setShowAdd] = useState(false);
  const [viewItem, setViewItem] = useState<Complaint | null>(null);
  const [resolveItem, setResolveItem] = useState<Complaint | null>(null);
  const [resolveNote, setResolveNote] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const curStr = searchParams.toString();
    if (curStr === lastUrlQueryRef.current) return;
    lastUrlQueryRef.current = curStr;
    const urlTab = searchParams.get('tab') as CStatus | 'All' | null;
    const urlPrio = (searchParams.get('priority') ?? 'all').toUpperCase();
    const nextQ = searchParams.get('q') ?? '';
    setTab(urlTab && TABS.includes(urlTab) ? urlTab : 'All'); setSearch(nextQ); setDebouncedSearch(nextQ);
    setPriorityFilter((['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(urlPrio) ? urlPrio : 'all') as 'all' | 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT');
    setHqEscalatedOnly(searchParams.get('hq') === '1');
  }, [searchParams]);

  useEffect(() => {
    const curStr = searchParams.toString();
    if (curStr !== lastUrlQueryRef.current) return;
    const next = new URLSearchParams(curStr);
    if (tab !== 'All') next.set('tab', tab); else next.delete('tab');
    if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim()); else next.delete('q');
    if (priorityFilter !== 'all') next.set('priority', priorityFilter); else next.delete('priority');
    if (hqEscalatedOnly) next.set('hq', '1'); else next.delete('hq');
    const nextStr = next.toString();
    if (nextStr !== curStr) { lastUrlQueryRef.current = nextStr; router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false }); }
  }, [tab, debouncedSearch, priorityFilter, hqEscalatedOnly, pathname, router, searchParams]);

  const isLoading = complaintsQuery.isPending;
  const errorMessage = complaintsQuery.isError ? resolveAdminCommunicationComplaintsErrorMessage(complaintsQuery.error, { network: t('COMPLAINT_ERROR_NETWORK'), timeout: t('COMPLAINT_ERROR_TIMEOUT'), generic: t('COMPLAINT_UNKNOWN_ERROR') }) : null;
  const [toast, setToast] = useState('');
  const toastTimeoutRef = useRef<number | null>(null);
  useEffect(() => () => { if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current); }, []);

  const complaintSchema = useMemo(() => createAdminCommunicationComplaintSchema({
    complaintTitleRequired: t('VALIDATION_COMPLAINT_TITLE_REQUIRED'),
    complaintDescriptionRequired: t('VALIDATION_COMPLAINT_DESCRIPTION_REQUIRED'),
    complaintPhoneInvalid: typeof t.has === 'function' && t.has('COMPLAINT_PHONE_INVALID') ? t('COMPLAINT_PHONE_INVALID') : 'Enter a valid phone number (7 to 15 digits).',
  }), [t]);

  const complaintForm = useForm<AdminCommunicationComplaintFormValues>({
    resolver: zodResolver(complaintSchema),
    defaultValues: { branchId: '', student: '', anonymous: false, title: '', description: '', priority: 'MEDIUM', category: '', seatNumber: '', studentPhone: '' },
    mode: 'onBlur',
  });

  const openAdd = () => {
    complaintForm.reset({ branchId: !isAllBranches && selectedBranch?.id ? selectedBranch.id : '', student: '', anonymous: false, title: '', description: '', priority: 'MEDIUM', category: '', seatNumber: '', studentPhone: '' });
    setShowAdd(true);
  };

  const showToast = (message: string) => {
    if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    setToast(message);
    toastTimeoutRef.current = window.setTimeout(() => { setToast(''); toastTimeoutRef.current = null; }, 3000);
  };

  const branchFiltered = useMemo(() => {
    if (isAllBranches || !selectedBranch) return complaints;
    const selectedId = selectedBranch.id.trim().toLowerCase();
    const selectedName = selectedBranch.name.trim().toLowerCase();
    return complaints.filter((c) => (c.branchId ? c.branchId.trim().toLowerCase() === selectedId : c.branchName?.trim().toLowerCase() === selectedName));
  }, [isAllBranches, selectedBranch, complaints]);

  const filtered = useMemo(() => {
    let list = tab === 'All' ? branchFiltered : branchFiltered.filter((c) => c.status === tab);
    if (priorityFilter !== 'all') list = list.filter((c) => (c.priority ?? 'MEDIUM') === priorityFilter);
    if (hqEscalatedOnly) list = list.filter((c) => Boolean(c.isEscalatedToHq));
    const q = debouncedSearch.trim().toLowerCase();
    if (q) {
      list = list.filter((c) => c.student.toLowerCase().includes(q) || (c.studentPhone ? c.studentPhone.toLowerCase().includes(q) : false) || (c.seatNumber ? c.seatNumber.toLowerCase().includes(q) : false) || c.id.toLowerCase().includes(q) || c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q) || (c.branchName ? c.branchName.toLowerCase().includes(q) : false));
    }
    return list;
  }, [tab, branchFiltered, priorityFilter, hqEscalatedOnly, debouncedSearch]);

  const handleAdd = async (values: AdminCommunicationComplaintFormValues) => {
    if (isMutating) return;
    const targetBranchId = values.branchId?.trim() || (!isAllBranches && selectedBranch?.id ? selectedBranch.id : '');
    if (!targetBranchId) {
      const msg = typeof t.has === 'function' && t.has('COMPLAINT_BRANCH_REQUIRED') ? t('COMPLAINT_BRANCH_REQUIRED') : t('COMPLAINT_SUBMISSION_BLOCKED');
      complaintForm.setError('branchId', { message: msg });
      showToast(msg);
      return;
    }
    try {
      await createComplaint({
        branchId: targetBranchId,
        subject: values.title.trim(),
        description: values.description.trim(),
        priority: values.priority ?? 'MEDIUM',
        anonymous: values.anonymous,
        ...(values.category?.trim() ? { category: values.category.trim() } : {}),
        ...(values.seatNumber?.trim() ? { seatNumber: values.seatNumber.trim() } : {}),
        ...(values.anonymous || !values.student.trim() ? {} : { studentName: values.student.trim() }),
        ...(values.anonymous || !values.studentPhone?.trim() ? {} : { studentPhone: values.studentPhone.trim() }),
      });
      setShowAdd(false);
      complaintForm.reset({ branchId: '', student: '', anonymous: false, title: '', description: '', priority: 'MEDIUM', category: '', seatNumber: '', studentPhone: '' });
      showToast(t('COMPLAINT_CREATED', { title: values.title.trim() }));
    } catch (err) {
      showToast(resolveAdminCommunicationComplaintsErrorMessage(err, { network: t('COMPLAINT_ERROR_NETWORK'), timeout: t('COMPLAINT_ERROR_TIMEOUT'), generic: t('COMPLAINT_SUBMISSION_BLOCKED') }));
    }
  };

  const markInProgress = async (id: string) => {
    if (isMutating) return;
    try { await updateComplaintStatus({ id, body: { status: 'IN_PROGRESS' } }); showToast(t('COMPLAINT_STATUS_UPDATED')); }
    catch (err) { showToast(resolveAdminCommunicationComplaintsErrorMessage(err, { network: t('COMPLAINT_ERROR_NETWORK'), timeout: t('COMPLAINT_ERROR_TIMEOUT'), generic: t('COMPLAINT_STATUS_UPDATE_BLOCKED') })); }
  };

  const handleResolve = async () => {
    if (isMutating || !resolveItem || !resolveNote.trim()) return;
    try { await updateComplaintStatus({ id: resolveItem.id, body: { status: 'RESOLVED', resolvedNote: resolveNote.trim() } }); showToast(t('COMPLAINT_RESOLVED', { title: resolveItem.title })); setResolveItem(null); setResolveNote(''); }
    catch (err) { showToast(resolveAdminCommunicationComplaintsErrorMessage(err, { network: t('COMPLAINT_ERROR_NETWORK'), timeout: t('COMPLAINT_ERROR_TIMEOUT'), generic: t('COMPLAINT_RESOLUTION_BLOCKED') })); }
  };

  const handleReopen = async (item: Complaint) => {
    if (isMutating) return;
    try { await updateComplaintStatus({ id: item.id, body: { status: 'OPEN' } }); showToast(t('COMPLAINT_REOPENED', { title: item.title })); }
    catch (err) { showToast(resolveAdminCommunicationComplaintsErrorMessage(err, { network: t('COMPLAINT_ERROR_NETWORK'), timeout: t('COMPLAINT_ERROR_TIMEOUT'), generic: t('COMPLAINT_STATUS_UPDATE_BLOCKED') })); }
  };

  const handleEscalate = async (item: Complaint) => {
    if (isMutating || item.isEscalatedToHq) return;
    const statusCode = item.status === ADMIN_COMMUNICATION_COMPLAINT_STATUS.IN_PROGRESS ? 'IN_PROGRESS' : 'OPEN';
    try { await updateComplaintStatus({ id: item.id, body: { status: statusCode, isEscalatedToHq: true } }); showToast(t('COMPLAINT_ESCALATED', { title: item.title })); }
    catch (err) { showToast(resolveAdminCommunicationComplaintsErrorMessage(err, { network: t('COMPLAINT_ERROR_NETWORK'), timeout: t('COMPLAINT_ERROR_TIMEOUT'), generic: t('COMPLAINT_STATUS_UPDATE_BLOCKED') })); }
  };

  const statusBadge = (s: CStatus) => {
    if (s === ADMIN_COMMUNICATION_COMPLAINT_STATUS.OPEN) return <span data-testid="admin_communication-page-state-001" className="inline-flex min-h-6 items-center gap-1.5 rounded-full border border-danger bg-danger-bg px-2.5 py-0.5 text-xs font-semibold text-danger-text whitespace-nowrap"><span className="h-1.5 w-1.5 rounded-full bg-danger motion-safe:animate-pulse" />{t('COMPLAINT_STATUS_OPEN')}</span>;
    if (s === ADMIN_COMMUNICATION_COMPLAINT_STATUS.IN_PROGRESS) return <span data-testid="admin_communication-page-state-002" className="inline-flex min-h-6 items-center gap-1.5 rounded-full border border-warning bg-warning-bg px-2.5 py-0.5 text-xs font-semibold text-warning-text whitespace-nowrap"><span className="h-1.5 w-1.5 rounded-full bg-warning" />{t('COMPLAINT_STATUS_IN_PROGRESS')}</span>;
    if (s === ADMIN_COMMUNICATION_COMPLAINT_STATUS.RESOLVED) return <span data-testid="admin_communication-page-state-003" className="inline-flex min-h-6 items-center gap-1.5 rounded-full border border-success bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text whitespace-nowrap"><span className="h-1.5 w-1.5 rounded-full bg-success" />{t('COMPLAINT_STATUS_RESOLVED')}</span>;
    return <span className="inline-flex min-h-6 items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold whitespace-nowrap bg-transparent text-text-secondary border-border">{t('COMPLAINT_STATUS_UNKNOWN')}</span>;
  };

  return (
    <div className="min-h-screen bg-page p-6 md:p-8">
      {errorMessage && (
        <div role="alert" className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text">
          <div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{errorMessage}</span></div>
          <button type="button" onClick={() => { void complaintsQuery.refetch(); }} className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('COMPLAINT_RETRY_SHORT')}</span>
          </button>
        </div>
      )}
      {toast && <div className="fixed bottom-6 end-6 z-50 rounded-xl border border-border bg-card px-4 py-3 text-xs font-semibold text-text-primary shadow-toast" role="status" aria-live="polite" aria-atomic="true">{toast}</div>}

      {showAdd && <AdminCommunicationComplaintAddModal form={complaintForm} onClose={() => setShowAdd(false)} onSubmit={handleAdd} isDemoMode={false} branches={branches} isAllBranches={isAllBranches} />}

      <AdminCommunicationComplaintDetailModal viewItem={viewItem} resolveItem={resolveItem} resolveNote={resolveNote} isDemoMode={false} isMutating={isMutating} onCloseView={() => setViewItem(null)} onCloseResolve={() => { setResolveItem(null); setResolveNote(''); }} onChangeResolveNote={setResolveNote} onConfirmResolve={handleResolve} statusBadge={statusBadge} formatComplaintDate={formatComplaintDate} />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-text-secondary">
            <MessageSquare className="h-3.5 w-3.5 text-primary-text" aria-hidden="true" />
            <span>{t('COMPLAINT_SUPPORT_BADGE')}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('COMPLAINTS_TITLE')}</h1>
          <p className="text-sm text-text-secondary">{t('COMPLAINTS_SUBTITLE')}</p>
        </div>
        <button
          type="button"
          data-testid="admin_communication-page-control-014"
          onClick={openAdd}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors shadow-card"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" /> {t('COMPLAINTS_ADD_BUTTON')}
        </button>
      </div>

      <AdminCommunicationComplaintsKpiGrid complaints={branchFiltered} />

      <AdminCommunicationComplaintsBranchBar selectedBranch={selectedBranch} isAllBranches={isAllBranches} complaints={complaints} tab={tab} setTab={setTab} tabs={TABS} search={search} onSearchChange={setSearch} priorityFilter={priorityFilter} onPriorityFilterChange={setPriorityFilter} hqEscalatedOnly={hqEscalatedOnly} onHqEscalatedOnlyChange={setHqEscalatedOnly} onExportCsv={() => { exportComplaintsCsv(filtered); showToast(t('COMPLAINT_EXPORT_CSV_TOAST', { count: filtered.length })); }} onExportExcel={() => { exportComplaintsExcel(filtered); showToast(t('COMPLAINT_EXPORT_EXCEL_TOAST', { count: filtered.length })); }} onPrint={() => printComplaintsReport(filtered, isAllBranches ? t('ALL_BRANCHES_LABEL') : displayValue(selectedBranch?.name))} />

      <div className="rounded-xl border border-border bg-card overflow-hidden p-0">
        <AdminCommunicationComplaintsTable
          complaints={filtered}
          isLoading={isLoading}
          errorMessage={errorMessage}
          tab={tab}
          isDemoMode={false}
          isMutating={isMutating}
          onView={setViewItem}
          onMarkInProgress={markInProgress}
          onResolve={setResolveItem}
          onReopen={(item) => { void handleReopen(item); }}
          onEscalate={(item) => { void handleEscalate(item); }}
          statusBadge={statusBadge}
          formatComplaintDate={formatComplaintDate}
          onRetry={() => { void complaintsQuery.refetch(); }}
        />
      </div>
    </div>
  );
}
export default AdminCommunicationComplaintsPage;
