'use client';
// RESPONSIBILITY: Render accessible sortable and paginated data table for manager dashboard reports.
import type { ManagerDashboardReportsNativeTableProps, ManagerDashboardReportsSortDirection, NativeCellParams } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsComponentTypes';
import { displayValue } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/utils/ManagerDashboardReportsDisplayValue';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useMemo, useState } from 'react';

export default function ManagerDashboardReportsNativeTable<T extends object>({
  rows,
  columns,
  getRowKey,
  labels,
  label,
}: ManagerDashboardReportsNativeTableProps<T>) {
  const tManagerUi = useTranslations('manager.manager_reports.ui');
  const pageSizeSelectId = useId();
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<ManagerDashboardReportsSortDirection>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const sortedRows = useMemo(() => {
    if (!sortField) return rows;
    const getValue = (row: T): unknown => (row as unknown as Record<string, unknown>)[sortField];
    return [...rows].sort((a, b) => {
      const left = getValue(a);
      const right = getValue(b);
      const comparison =
        typeof left === 'number' && typeof right === 'number'
          ? left - right
          : String(left ?? '').localeCompare(String(right ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [rows, sortField, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const visibleRows = sortedRows.slice(effectivePage * pageSize, effectivePage * pageSize + pageSize);

  const changeSort = (field: string) => {
    if (sortField === field) setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDirection('asc');
    }
    setPage(0);
  };

  return (
    <div className="w-full min-w-0">
      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse text-start" aria-label={label} aria-rowcount={rows.length + 1}>
          <thead>
            <tr className="border-b border-border bg-surface-highlight text-xs uppercase text-text-secondary font-semibold">
              {columns.map((column) => {
                const colLabel = column.headerName ?? String(column.field ?? '—');
                const sortState =
                  sortField === column.field
                    ? sortDirection === 'asc'
                      ? tManagerUi('sort_ascending')
                      : tManagerUi('sort_descending')
                    : tManagerUi('sort_unsorted');
                return (
                  <th
                    key={column.field ?? column.headerName ?? colLabel}
                    scope="col"
                    aria-sort={sortField === column.field ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
                    className="px-3 py-3 font-semibold whitespace-nowrap"
                  >
                    {column.field && column.sortable !== false ? (
                      <button
                        type="button"
                        className="group inline-flex items-center gap-1.5 min-h-11 text-start rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        onClick={() => changeSort(String(column.field))}
                        aria-label={tManagerUi('sort_by_column', { column: colLabel, state: sortState })}
                      >
                        <span>{colLabel}</span>
                        {sortField === column.field ? (
                          sortDirection === 'asc' ? (
                            <ArrowUp size={18} strokeWidth={2} className="text-primary-text font-bold shrink-0" aria-hidden="true" />
                          ) : (
                            <ArrowDown size={18} strokeWidth={2} className="text-primary-text font-bold shrink-0" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown size={18} strokeWidth={2} className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-colors shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      colLabel
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr key={getRowKey(row)} className="border-b border-border last:border-0 hover:bg-surface-hover even:bg-surface-zebra h-12">
                {columns.map((column) => {
                  const rawValue = column.field ? (row as unknown as Record<string, unknown>)[column.field] : undefined;
                  const value: NativeCellParams<T>['value'] =
                    typeof rawValue === 'string' || typeof rawValue === 'number' || typeof rawValue === 'boolean'
                      ? rawValue
                      : rawValue == null
                        ? null
                        : String(rawValue);
                  const params: NativeCellParams<T> = { data: row, value };
                  const content = column.cellRenderer
                    ? column.cellRenderer(params)
                    : column.valueFormatter
                      ? column.valueFormatter(params)
                      : displayValue(rawValue);
                  return (
                    <td
                      key={column.field ?? column.headerName ?? String(column.field ?? '')}
                      className={`px-3 py-3 align-middle text-sm ${typeof column.cellClass === 'function' ? column.cellClass(params) : column.cellClass ?? ''}`}
                    >
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-3 py-3 text-sm text-text-secondary">
        <span>
          {labels?.range
            ? labels.range(rows.length === 0 ? 0 : effectivePage * pageSize + 1, Math.min((effectivePage + 1) * pageSize, rows.length), rows.length)
            : tManagerUi('pagination_range', {
                start: rows.length === 0 ? 0 : effectivePage * pageSize + 1,
                end: Math.min((effectivePage + 1) * pageSize, rows.length),
                total: rows.length,
              })}
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <label htmlFor={pageSizeSelectId} className="text-xs text-text-secondary whitespace-nowrap">
              {tManagerUi('rows_per_page')}
            </label>
            <select name="rowsPerPage"
              id={pageSizeSelectId}
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
              className="min-h-11 rounded border border-border-input bg-input px-2 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="mgr-btn-ghost mgr-btn-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              disabled={effectivePage <= 0}
              onClick={() => setPage((current) => Math.max(0, Math.min(current, pageCount - 1) - 1))}
            >
              {labels?.previous ?? tManagerUi('previous_page')}
            </button>
            <span className="text-xs text-text-secondary px-1">
              {tManagerUi('page_of', { page: effectivePage + 1, total: pageCount })}
            </span>
            <button
              type="button"
              className="mgr-btn-ghost mgr-btn-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              disabled={effectivePage >= pageCount - 1}
              onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
            >
              {labels?.next ?? tManagerUi('next_page')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
