'use client';

import { AdminCommunicationComplaintActionButtons } from '@/app/frontend_admin/admin_communication/communication_complaints/components/AdminCommunicationComplaintActionButtons';
import { ADMIN_COMMUNICATION_COMPLAINT_STATUS } from '@/app/frontend_admin/admin_communication/communication_complaints/constants/admin_communication_complaints.constants';
import type { CStatus, Complaint } from '@/app/frontend_admin/admin_communication/communication_complaints/types/AdminCommunicationComplaintsComponentTypes';
import {
  getStudentInitials,
  resolveComplaintCategory,
  resolvePriority,
} from '@/app/frontend_admin/admin_communication/communication_complaints/utils/adminCommunicationComplaintsPresentation';
import AdminCommunicationEmptyState from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveEmptyState';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { displayValue } from '@/lib/display_value';
import {
  ArrowDown, ArrowUp, ArrowUpDown, Building2, Clock,
  RefreshCw, SearchX, ShieldAlert,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

type ComplaintSortField = 'title' | 'branchName' | 'student' | 'status' | 'date';

interface AdminCommunicationComplaintsTableProps {
  complaints: Complaint[];
  isLoading: boolean;
  errorMessage: string | null;
  tab: CStatus | 'All';
  isDemoMode: boolean;
  isMutating?: boolean;
  onView: (item: Complaint) => void;
  onMarkInProgress: (id: string) => void;
  onResolve: (item: Complaint) => void;
  onReopen?: (item: Complaint) => void;
  onEscalate?: (item: Complaint) => void;
  statusBadge: (s: CStatus) => React.ReactNode;
  formatComplaintDate: (value: string) => string;
  onRetry: () => void;
}

export function AdminCommunicationComplaintsTable({
  complaints,
  isLoading,
  errorMessage,
  tab,
  isMutating = false,
  onView,
  onMarkInProgress,
  onResolve,
  onReopen,
  onEscalate,
  statusBadge,
  formatComplaintDate,
  onRetry,
}: AdminCommunicationComplaintsTableProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const [sortField, setSortField] = useState<ComplaintSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (page > 0 && page * pageSize >= complaints.length) {
      setPage(0);
    }
  }, [page, pageSize, complaints.length]);

  const toggleSort = (field: ComplaintSortField) => {
    setPage(0);
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDirection('asc'); }
  };

  const sortedComplaints = useMemo(() => {
    if (!sortField) return complaints;
    return [...complaints].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' });
        return sortDirection === 'asc' ? cmp : -cmp;
      }
      return 0;
    });
  }, [complaints, sortField, sortDirection]);

  const paginated = useMemo(() => sortedComplaints.slice(page * pageSize, (page + 1) * pageSize), [sortedComplaints, page, pageSize]);

  const renderSortableHeader = (field: ComplaintSortField, label: string, align: 'left' | 'right' | 'center' = 'left') => {
    const isActive = sortField === field;
    const alignClass = align === 'right' ? 'text-end' : align === 'center' ? 'text-center' : 'text-start';
    const btnAlign = align === 'right' ? 'ms-auto' : align === 'center' ? 'mx-auto' : '';
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className={`py-3 px-2.5 whitespace-nowrap text-xs font-semibold uppercase tracking-wider text-text-secondary ${alignClass}`}>
        <button type="button" onClick={() => toggleSort(field)} className={`group inline-flex min-h-11 items-center gap-1.5 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 ${btnAlign}`} aria-label={t(isActive && sortDirection === 'asc' ? 'COMPLAINT_SORT_DESC_ARIA' : 'COMPLAINT_SORT_ASC_ARIA', { label })}>
          <span>{label}</span>
          {isActive ? (sortDirection === 'asc' ? <ArrowUp className="text-primary-text font-bold shrink-0" size={13} aria-hidden="true" /> : <ArrowDown className="text-primary-text font-bold shrink-0" size={13} aria-hidden="true" />) : <ArrowUpDown className="text-text-secondary opacity-50 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" size={13} aria-hidden="true" />}
        </button>
      </th>
    );
  };

  if (isLoading) {
    return (
      <div className="flex min-h-72 items-center justify-center rounded-2xl border border-border bg-card p-8 text-text-secondary">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 motion-safe:animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <span className="text-sm font-semibold">{t('COMPLAINT_LOADING')}</span>
        </div>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div role="alert" className="rounded-2xl border border-danger bg-danger-bg p-8 text-center text-danger-text">
        <p className="text-sm font-semibold">{t('COMPLAINT_LOAD_ERROR_PREFIX')} {errorMessage}</p>
        <button type="button" className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover motion-safe:transition-colors" onClick={onRetry}>
          <RefreshCw size={14} aria-hidden="true" />
          {t('COMPLAINT_RETRY')}
        </button>
      </div>
    );
  }

  if (complaints.length === 0) {
    return (
      <AdminCommunicationEmptyState
        icon={SearchX}
        testId="admin_communication-page-state-016"
        iconTestId="admin_communication-page-state-017"
        titleTestId="admin_communication-page-state-018"
        title={tab === 'All' ? t('COMPLAINT_EMPTY_ALL') : t('COMPLAINT_EMPTY_STATUS', { status: tab === ADMIN_COMMUNICATION_COMPLAINT_STATUS.OPEN ? t('COMPLAINT_STATUS_OPEN') : tab === ADMIN_COMMUNICATION_COMPLAINT_STATUS.IN_PROGRESS ? t('COMPLAINT_STATUS_IN_PROGRESS') : t('COMPLAINT_STATUS_RESOLVED') })}
        description={t('COMPLAINT_EMPTY_DESCRIPTION')}
      />
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="space-y-3 p-4 md:hidden" aria-label={t('COMPLAINT_MOBILE_CARD_LIST_ARIA')}>
        {paginated.map((c) => {
          const category = resolveComplaintCategory(c);
          const priority = resolvePriority(c);
          const CategoryIcon = category.icon;
          return (
            <article key={c.id} className="rounded-xl border border-border bg-surface-highlight p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-primary break-words">{c.title}</p>
                  <p className="mt-0.5 text-xs text-text-secondary"><span className="font-mono font-semibold text-primary-text" title={c.id}>#{c.id.length > 12 ? c.id.slice(0, 8).toUpperCase() : c.id}</span> · {displayValue(c.branchName)}</p>
                </div>
                {statusBadge(c.status)}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold border ${category.badgeClass}`}><CategoryIcon size={11} className="shrink-0" aria-hidden="true" /><span>{category.label}</span></span>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${priority.badgeClass}`}><span className={`h-1.5 w-1.5 rounded-full ${priority.dotClass}`} aria-hidden="true" /><span>{priority.label}</span></span>
                {c.isEscalatedToHq && <span className="inline-flex items-center gap-1 rounded-md border border-danger bg-danger-bg px-2 py-0.5 text-xs font-bold text-danger-text"><ShieldAlert size={11} className="shrink-0 text-danger-text" aria-hidden="true" />{t('COMPLAINT_HQ_ESCALATED_BADGE')}</span>}
                <span className="text-text-secondary">{formatComplaintDate(c.date)}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                <span className="text-text-secondary truncate">{t('TABLE_STUDENT')}: <strong className="text-text-primary">{displayValue(c.student)}</strong></span>
                <AdminCommunicationComplaintActionButtons complaint={c} isMutating={isMutating} onView={onView} onMarkInProgress={onMarkInProgress} onResolve={onResolve} onReopen={onReopen} onEscalate={onEscalate} t={t} includeWhatsApp isMobile />
              </div>
            </article>
          );
        })}
      </div>
      <div className="hidden md:block w-full overflow-x-auto">
        <table className="w-full border-collapse text-xs text-start">
          <thead>
            <tr className="border-b border-border bg-surface-highlight">
              <th className="py-3 px-2.5 text-start w-10 text-xs font-semibold text-text-secondary uppercase tracking-wider">{t('TABLE_NUMBER')}</th>
              {renderSortableHeader('title', t('TABLE_TITLE'))}
              {renderSortableHeader('student', t('TABLE_STUDENT'))}
              {renderSortableHeader('branchName', t('TABLE_BRANCH'))}
              {renderSortableHeader('status', t('TABLE_STATUS'), 'center')}
              {renderSortableHeader('date', t('TABLE_DATE'))}
              <th className="sticky end-0 z-10 bg-surface-highlight py-3 px-2.5 text-end text-xs font-semibold text-text-secondary uppercase tracking-wider shadow-card">{t('TABLE_ACTIONS')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-text-primary">
            {paginated.map((c, i) => {
              const category = resolveComplaintCategory(c);
              const priority = resolvePriority(c);
              const CategoryIcon = category.icon;
              return (
                <tr key={c.id} className="group hover:bg-surface-hover even:bg-surface-zebra motion-safe:transition-colors">
                  <td className="py-3 px-2.5 font-mono text-text-secondary font-semibold">{String(page * pageSize + i + 1).padStart(2, '0')}</td>
                  <td className="py-3 px-2.5 max-w-xs">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md border border-border-focus bg-primary-subtle text-primary-text" title={c.id}>#{c.id.length > 12 ? c.id.slice(0, 8).toUpperCase() : c.id}</span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border ${category.badgeClass}`}><CategoryIcon size={11} className="shrink-0" aria-hidden="true" /><span>{category.label}</span></span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs border ${priority.badgeClass}`}><span className={`h-1.5 w-1.5 rounded-full ${priority.dotClass}`} /><span>{priority.label}</span></span>
                      {c.isEscalatedToHq && <span className="inline-flex items-center gap-1 rounded-md border border-danger bg-danger-bg px-2 py-0.5 text-xs font-bold text-danger-text motion-safe:animate-pulse"><ShieldAlert size={11} className="shrink-0 text-danger-text" aria-hidden="true" />{t('COMPLAINT_HQ_ESCALATED_BADGE')}</span>}
                    </div>
                    <button type="button" onClick={() => onView(c)} className="text-start font-bold text-sm text-text-primary hover:text-primary-text motion-safe:transition-colors cursor-pointer group-hover:underline block truncate max-w-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded" title={c.title}>{c.title}</button>
                  </td>
                  <td className="py-3 px-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-on-primary shadow-card shrink-0">{getStudentInitials(c.student)}</div>
                      <div>
                        <p className="font-bold text-xs text-text-primary leading-tight">{c.student}</p>
                        <div className="flex items-center gap-1 text-xs text-text-secondary mt-0.5">{c.seatNumber ? <span className="font-mono text-primary-text font-medium">{c.seatNumber}</span> : <span>{t('COMPLAINT_REGISTERED_MEMBER')}</span>}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2.5 whitespace-nowrap"><span className="inline-flex max-w-32 items-center gap-1 rounded-lg border border-border bg-surface-highlight px-2 py-1 text-xs font-semibold text-text-primary shadow-card truncate" title={displayValue(c.branchName)}><Building2 size={13} className="text-primary-text shrink-0" aria-hidden="true" /><span className="truncate">{displayValue(c.branchName)}</span></span></td>
                  <td className="py-3 px-2.5 text-center whitespace-nowrap">{statusBadge(c.status)}</td>
                  <td className="py-3 px-2.5 whitespace-nowrap">
                    <div className="font-mono text-xs text-text-primary font-semibold">{formatComplaintDate(c.date)}</div>
                    <div className="text-xs text-text-secondary flex items-center gap-1 mt-0.5"><Clock size={10} className="text-text-secondary" aria-hidden="true" /><span>{t('COMPLAINT_LOGGED_IN_LIBRARY')}</span></div>
                  </td>
                  <td className="sticky end-0 z-10 bg-card group-hover:bg-surface-hover py-3 px-2.5 text-end whitespace-nowrap shadow-card"><AdminCommunicationComplaintActionButtons complaint={c} isMutating={isMutating} onView={onView} onMarkInProgress={onMarkInProgress} onResolve={onResolve} onReopen={onReopen} onEscalate={onEscalate} t={t} includeWhatsApp /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border p-4 bg-surface-highlight">
        <AdminTablePagination page={page} pageSize={pageSize} totalRows={sortedComplaints.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </div>
    </div>
  );
}

export default AdminCommunicationComplaintsTable;
