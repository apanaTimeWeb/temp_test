'use client';

import { ATTENDANCE_STATUS_VARIANTS } from '@/app/frontend_admin/admin_staff/staff_attendance/constants/admin_staff_attendance.constants';
import type { StaffAttendanceRecord } from '@/app/frontend_admin/admin_staff/staff_attendance/schemas/AdminStaffAttendanceSchema';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import {
ArrowDown,
ArrowUp,
ArrowUpDown,
Building2,
Clock,
Edit3,
Eye
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

interface Props {
  records: StaffAttendanceRecord[];
  onInspect: (record: StaffAttendanceRecord) => void;
  onRegularize: (record: StaffAttendanceRecord) => void;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function AdminStaffAttendanceLogTable({ records, onInspect, onRegularize }: Props) {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;
  const shiftLabel = (shiftType: string, shiftName?: string) =>
    shiftType === 'UNASSIGNED' && shiftName?.trim() ? shiftName.trim() : tOr(`SHIFT_${shiftType}`, shiftType);
  const displayStaffCode = (staffId: string) => (!staffId || UUID_RE.test(staffId) ? null : `#${staffId}`);
  type AttendanceSortField = 'staffName' | 'date' | 'role' | 'branchName' | 'shiftType' | 'clockIn' | 'clockOut' | 'totalHours' | 'status';
  const [sortField, setSortField] = useState<AttendanceSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setPage(0);
  }, [records.length]);

  const toggleSort = (field: AttendanceSortField) => {
    setPage(0);
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedRecords = useMemo(() => {
    if (!sortField) return records;
    return [...records].sort((a, b) => {
      const aVal = a[sortField] ?? '';
      const bVal = b[sortField] ?? '';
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
  }, [records, sortField, sortDirection]);

  const paginatedRecords = useMemo(
    () => sortedRecords.slice(page * pageSize, (page + 1) * pageSize),
    [sortedRecords, page, pageSize]
  );

  const renderSortableHeader = (field: AttendanceSortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="px-4 py-3 whitespace-nowrap">
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className="group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1"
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

  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-12 text-center">
        <Clock className="h-10 w-10 text-text-disabled" />
        <h3 className="mt-3 text-base font-semibold text-text-primary">{t('LOGS_EMPTY_TITLE')}</h3>
        <p className="mt-1 text-sm text-text-secondary">{t('LOGS_EMPTY_DESC')}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="space-y-3 p-3 md:hidden" aria-label={t('TAB_LOGS')}>
        {paginatedRecords.map((r) => {
          const statusBadgeClass = ATTENDANCE_STATUS_VARIANTS[r.status] || 'bg-surface text-text-secondary';
          return (
            <article key={`m-${r.id}`} className="rounded-xl border border-border bg-surface-highlight p-4 space-y-2.5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-text-primary">{r.staffName}</div>
                  <div className="text-xs text-text-secondary">{r.role} · {r.branchName}</div>
                </div>
                <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass}`}>
                  {t(`STATUS_${r.status}`)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-text-secondary">
                <div>{r.date || '—'} · {shiftLabel(r.shiftType, r.shiftName)}{r.shiftTiming ? ` (${r.shiftTiming})` : ''}</div>
                <div className="text-end font-mono text-text-primary">
                  {r.clockIn || '—'} → {r.clockOut || '—'}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
                <span className="font-mono text-xs text-text-secondary">
                  {r.totalHours !== null && r.totalHours !== undefined ? t('HOURS_SUFFIX', { hours: r.totalHours }) : '—'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onInspect(r)}
                    aria-label={t('ACTION_INSPECT')}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <Eye size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRegularize(r)}
                    aria-label={t('ACTION_REGULARIZE')}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-primary bg-info-bg text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <Edit3 size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <div className="hidden w-full overflow-x-auto md:block">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-surface text-xs font-semibold uppercase tracking-wider text-text-secondary">
            <tr>
              {renderSortableHeader('staffName', t('COL_STAFF'))}
              {renderSortableHeader('date', tOr('COL_DATE', 'Date'))}
              {renderSortableHeader('role', t('COL_ROLE'))}
              {renderSortableHeader('branchName', t('COL_BRANCH'))}
              {renderSortableHeader('shiftType', t('COL_SHIFT'))}
              {renderSortableHeader('clockIn', t('COL_CLOCK_IN'))}
              {renderSortableHeader('clockOut', t('COL_CLOCK_OUT'))}
              {renderSortableHeader('totalHours', t('COL_HOURS'))}
              {renderSortableHeader('status', t('COL_STATUS'))}
              <th scope="col" className="px-4 py-3 text-end">{t('COL_ACTIONS')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginatedRecords.map((r) => {
              const statusBadgeClass = ATTENDANCE_STATUS_VARIANTS[r.status] || 'bg-surface text-text-secondary';
              return (
                <tr key={r.id} className="motion-safe:transition-colors hover:bg-surface-hover">
                  <td className="px-4 py-3 font-medium text-text-primary">
                    <div>
                      <span className="font-semibold">{r.staffName}</span>
                      {displayStaffCode(r.staffId) && (
                        <span className="block font-mono text-xs text-text-secondary">{displayStaffCode(r.staffId)}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-text-secondary whitespace-nowrap">
                    {r.date || '—'}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    <span className="inline-block rounded-md bg-surface px-2 py-0.5 text-xs font-medium text-text-primary border border-border">
                      {r.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    <span className="inline-flex items-center gap-1 text-xs">
                      <Building2 size={13} className="text-primary-text" />
                      {r.branchName}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    <div className="text-xs">
                      <span className="font-medium text-text-primary">{shiftLabel(r.shiftType, r.shiftName)}</span>
                      {r.shiftTiming && <span className="block text-text-disabled">{r.shiftTiming}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-text-primary">
                    {r.clockIn ? (
                      <span className="font-mono text-xs">{r.clockIn}</span>
                    ) : (
                      <span className="text-xs text-text-disabled">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-text-primary">
                    {r.clockOut ? (
                      <span className="font-mono text-xs">{r.clockOut}</span>
                    ) : (
                      <span className="text-xs text-text-disabled">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-text-primary">
                    {r.totalHours !== null && r.totalHours !== undefined ? t('HOURS_SUFFIX', { hours: r.totalHours }) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass}`}>
                      {t(`STATUS_${r.status}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onInspect(r)}
                        title={t('ACTION_INSPECT')}
                        aria-label={t('ACTION_INSPECT')}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRegularize(r)}
                        title={t('ACTION_REGULARIZE')}
                        aria-label={t('ACTION_REGULARIZE')}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-primary bg-info-bg text-primary-text hover:opacity-90 motion-safe:hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all"
                      >
                        <Edit3 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <AdminTablePagination
        id="admin-staff-attendance-logs-page-size"
        page={page}
        pageSize={pageSize}
        totalRows={records.length}
        totalCount={records.length}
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
    </div>
  );
}

export default AdminStaffAttendanceLogTable;

