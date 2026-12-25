'use client';

import type {
StaffLeaveRequest,
} from '@/app/frontend_admin/admin_staff/staff_attendance/schemas/AdminStaffAttendanceSchema';
import { AdminStaffAttendanceLeaveConfirmDialog } from '@/app/frontend_admin/admin_staff/staff_attendance/components/AdminStaffAttendanceLeaveConfirmDialog';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { ArrowDown, ArrowUp, ArrowUpDown, Check, Loader2, UserX, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

interface LeavesProps {
  leaveRequests: StaffLeaveRequest[];
  onAction: (leaveId: string, action: 'APPROVE' | 'REJECT') => void;
  pendingLeaveId?: string | null;
  isDecidingLeave?: boolean;
}

type LeaveSortField = 'staffName' | 'branchName' | 'leaveType' | 'daysCount' | 'status';

export function AdminStaffAttendanceLeavesSection({
  leaveRequests,
  onAction,
  pendingLeaveId = null,
  isDecidingLeave = false,
}: LeavesProps) {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;
  const leaveTypeLabel = (type: string) => tOr(`LEAVE_TYPE_${type}`, type);
  const leaveStatusLabel = (status: string) => tOr(`LEAVE_STATUS_${status}`, status);
  const [sortField, setSortField] = useState<LeaveSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [confirmTarget, setConfirmTarget] = useState<{ req: StaffLeaveRequest; action: 'APPROVE' | 'REJECT' } | null>(null);
  const isBusy = isDecidingLeave || pendingLeaveId !== null;

  useEffect(() => {
    setPage(0);
  }, [leaveRequests.length]);

  const toggleSort = (field: LeaveSortField) => {
    setPage(0);
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedRequests = useMemo(() => {
    if (!sortField) return leaveRequests;
    return [...leaveRequests].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' });
        return sortDirection === 'asc' ? cmp : -cmp;
      }
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        const diff = aVal - bVal;
        return sortDirection === 'asc' ? diff : -diff;
      }
      return 0;
    });
  }, [leaveRequests, sortField, sortDirection]);

  const paginatedRequests = useMemo(
    () => sortedRequests.slice(page * pageSize, (page + 1) * pageSize),
    [sortedRequests, page, pageSize]
  );

  const renderSortableHeader = (field: LeaveSortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="px-4 py-3 whitespace-nowrap">
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className="group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded px-1 -mx-1"
          aria-label={isActive && sortDirection === 'asc' ? tOr('SORT_DESC_ARIA', `${label}, sort descending`, { label }) : tOr('SORT_ASC_ARIA', `${label}, sort ascending`, { label })}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />
            ) : (
              <ArrowDown className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" size={14} aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  if (leaveRequests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-12 text-center">
        <UserX className="h-10 w-10 text-text-disabled" />
        <h3 className="mt-3 text-base font-semibold text-text-primary">{t('NO_LEAVES_TITLE')}</h3>
        <p className="mt-1 text-sm text-text-secondary">{t('NO_LEAVES_DESC')}</p>
      </div>
    );
  }

  const badgeStyles = {
    CASUAL: 'bg-info-bg text-info-text border-border',
    SICK: 'bg-warning-bg text-warning-text border-border',
    VACATION: 'bg-primary-subtle text-primary-text border-border',
    EMERGENCY: 'bg-danger-bg text-danger-text border-border',
    UNPAID: 'bg-surface-highlight text-text-secondary border-border',
  };

  const statusStyles = {
    PENDING: 'bg-warning-bg text-warning-text border-warning-bg',
    APPROVED: 'bg-success-bg text-success-text border-success-bg',
    REJECTED: 'bg-danger-bg text-danger-text border-danger-bg',
  };

  return (
    <div className="space-y-4">
      {/* Mobile Card View */}
      <div className="space-y-3 md:hidden">
        {paginatedRequests.map((req) => (
          <article key={req.id} className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="font-semibold text-text-primary">{req.staffName}</h4>
                <p className="text-xs text-text-secondary">{req.role} · {req.branchName}</p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border ${statusStyles[req.status]}`}>
                {leaveStatusLabel(req.status)}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className={`rounded px-2 py-0.5 font-medium border ${badgeStyles[req.leaveType]}`}>
                {leaveTypeLabel(req.leaveType)}
              </span>
              <span className="text-text-secondary">
                {req.startDate} {tOr('DATE_TO', 'to')} {req.endDate} ({t('DAYS_UNIT', { count: req.daysCount })})
              </span>
            </div>

            <p className="text-xs text-text-secondary bg-surface p-2 rounded-md border border-border">
              &ldquo;{req.reason}&rdquo;
            </p>

            {req.status === 'PENDING' && (
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setConfirmTarget({ req, action: 'APPROVE' })}
                  className="flex-1 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors"
                >
                  {pendingLeaveId === req.id ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
                  {t('ACTION_APPROVE_LEAVE')}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setConfirmTarget({ req, action: 'REJECT' })}
                  className="flex-1 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-danger bg-danger-bg px-3 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors"
                >
                  {pendingLeaveId === req.id ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
                  {t('ACTION_REJECT_LEAVE')}
                </button>
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-surface text-xs font-semibold uppercase text-text-secondary">
            <tr>
              {renderSortableHeader('staffName', t('COL_STAFF'))}
              {renderSortableHeader('branchName', t('COL_BRANCH'))}
              {renderSortableHeader('leaveType', t('COL_LEAVE_TYPE'))}
              {renderSortableHeader('daysCount', t('COL_DURATION'))}
              <th scope="col" className="px-4 py-3">{t('COL_REASON')}</th>
              {renderSortableHeader('status', t('COL_STATUS'))}
              <th scope="col" className="px-4 py-3 text-right">{t('COL_ACTIONS')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginatedRequests.map((req) => (
              <tr key={req.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                <td className="px-4 py-3 font-medium text-text-primary">
                  <div>{req.staffName}</div>
                  <div className="text-xs text-text-secondary">{req.role}</div>
                </td>
                <td className="px-4 py-3 text-text-secondary">{req.branchName}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium border ${badgeStyles[req.leaveType]}`}>
                    {leaveTypeLabel(req.leaveType)}
                  </span>
                </td>
                <td className="px-4 py-3 text-text-secondary text-xs">
                  <div>{req.startDate} {tOr('DATE_TO', 'to')} {req.endDate}</div>
                  <div className="font-semibold text-text-primary">{t('DAYS_UNIT', { count: req.daysCount })}</div>
                </td>
                <td className="px-4 py-3 text-xs text-text-secondary max-w-xs truncate" title={req.reason}>
                  {req.reason}
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border ${statusStyles[req.status]}`}>
                    {leaveStatusLabel(req.status)}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {req.status === 'PENDING' ? (
                    <div className="flex justify-end items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmTarget({ req, action: 'APPROVE' })}
                        className="inline-flex min-h-11 items-center gap-1 rounded-md bg-primary px-2.5 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors"
                      >
                        {pendingLeaveId === req.id ? <Loader2 size={13} className="motion-safe:animate-spin" aria-hidden="true" /> : <Check size={13} aria-hidden="true" />}
                        {t('ACTION_APPROVE_LEAVE')}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmTarget({ req, action: 'REJECT' })}
                        className="inline-flex min-h-11 items-center gap-1 rounded-md border border-danger bg-danger-bg px-2 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors"
                      >
                        {pendingLeaveId === req.id ? <Loader2 size={13} className="motion-safe:animate-spin" aria-hidden="true" /> : <X size={13} aria-hidden="true" />}
                        {t('ACTION_REJECT_LEAVE')}
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-text-disabled">{t('LEAVE_DECIDED')}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      <AdminTablePagination
        id="admin-staff-attendance-leaves-page-size"
        page={page}
        pageSize={pageSize}
        totalRows={leaveRequests.length}
        totalCount={leaveRequests.length}
        onPageChange={setPage}
        onPageSizeChange={(newPageSize) => {
          setPageSize(newPageSize);
          setPage(0);
        }}
        labels={{
          showing: t('PAGINATION_SHOWING'),
          of: t('PAGINATION_OF'),
          results: t('PAGINATION_RESULTS'),
          rowsPerPage: t('PAGINATION_ROWS_PER_PAGE'),
          previous: t('PAGINATION_PREVIOUS'),
          next: t('PAGINATION_NEXT'),
          page: t('PAGINATION_PAGE'),
        }}
      />
      <AdminStaffAttendanceLeaveConfirmDialog
        pendingAction={confirmTarget}
        isSubmitting={isBusy}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={() => {
          if (!confirmTarget) return;
          const { req, action } = confirmTarget;
          setConfirmTarget(null);
          onAction(req.id, action);
        }}
      />
    </div>
  );
}

export default AdminStaffAttendanceLeavesSection;
