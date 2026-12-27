'use client';
// RESPONSIBILITY: Accessible responsive table (desktop sticky thead + mobile card stack) with sort and pagination.

import type {
  ManagerAttendanceAbsenteeReportNativeTableProps,
  ManagerAttendanceAbsenteeReportSortDirection,
  NativeCellParams,
  NativeColumn,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import { displayValue } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportDisplayValue';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useMemo, useState } from 'react';

export type { NativeCellParams, NativeColumn };

export default function ManagerAttendanceAbsenteeReportNativeTable<T extends object>({
  rows,
  columns,
  getRowKey,
  renderMobileCard,
  labels,
}: ManagerAttendanceAbsenteeReportNativeTableProps<T>) {
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] =
    useState<ManagerAttendanceAbsenteeReportSortDirection>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const sortedRows = useMemo(() => {
    if (!sortField) return rows;
    const getValue = (row: T): unknown => (row as unknown as Record<string, unknown>)[sortField];
    return [...rows].sort((a, b) => {
      const left = getValue(a);
      const right = getValue(b);
      const cmp =
        typeof left === 'number' && typeof right === 'number'
          ? left - right
          : String(left ?? '').localeCompare(String(right ?? ''), undefined, {
              numeric: true,
              sensitivity: 'base',
            });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [rows, sortField, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const startItem = rows.length === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, rows.length);
  const visibleRows = sortedRows.slice(effectivePage * pageSize, effectivePage * pageSize + pageSize);

  const changeSort = (field: string) => {
    if (sortField === field) setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDirection('asc');
    }
    setPage(0);
  };

  return (
    <div className="w-full min-w-0">
      {renderMobileCard && (
        <div className="md:hidden divide-y divide-border">
          {visibleRows.map((row) => (
            <div key={getRowKey(row)} className="py-3">
              {renderMobileCard(row)}
            </div>
          ))}
        </div>
      )}

      <div className={`${renderMobileCard ? 'hidden md:block' : ''} w-full overflow-x-auto`}>
        <table className="w-full border-collapse text-left" aria-rowcount={rows.length + 1}>
          <thead className="sticky top-0 z-10 bg-surface-highlight">
            <tr className="border-b border-border text-xs uppercase text-text-secondary font-semibold">
              {columns.map((column) => {
                const key = column.field ?? column.headerName ?? 'col';
                const isSorted = sortField === column.field;
                const dirText = isSorted ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'unsorted';
                return (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={isSorted ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
                    className="px-3 py-3 font-semibold whitespace-nowrap"
                  >
                    {column.field && column.sortable !== false ? (
                      <button
                        type="button"
                        className="group inline-flex min-h-11 items-center gap-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
                        onClick={() => changeSort(String(column.field))}
                        aria-label={
                          labels?.sortAria
                            ? labels.sortAria(column.headerName ?? column.field, dirText)
                            : `Sort by ${column.headerName ?? column.field}, ${dirText}`
                        }
                      >
                        <span>{column.headerName ?? column.field}</span>
                        {isSorted ? (
                          sortDirection === 'asc' ? (
                            <ArrowUp size={14} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
                          ) : (
                            <ArrowDown size={14} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown
                            size={14}
                            strokeWidth={2}
                            className="text-text-secondary opacity-50 group-hover:opacity-100 motion-safe:transition-opacity shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    ) : (
                      (column.headerName ?? column.field ?? '—')
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr
                key={getRowKey(row)}
                className="border-b border-border last:border-0 hover:bg-surface-hover h-14"
              >
                {columns.map((column) => {
                  const key = column.field ?? column.headerName ?? 'cell';
                  const rawValue = column.field
                    ? (row as unknown as Record<string, unknown>)[column.field]
                    : undefined;
                  const value: NativeCellParams<T>['value'] =
                    typeof rawValue === 'string' ||
                    typeof rawValue === 'number' ||
                    typeof rawValue === 'boolean'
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
                      key={key}
                      className={`px-3 py-2.5 align-middle text-sm ${
                        typeof column.cellClass === 'function'
                          ? column.cellClass(params)
                          : (column.cellClass ?? '')
                      }`}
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

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-3 py-3 text-xs text-text-secondary">
        <span>
          {labels?.range
            ? labels.range(startItem, endItem, rows.length)
            : `${startItem}–${endItem} / ${rows.length}`}
        </span>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <div className="flex items-center gap-1.5">
            <label
              htmlFor="rows-per-page-absentee-report"
              className="text-xs text-text-secondary whitespace-nowrap"
            >
              {labels?.rowsPerPage ?? 'Rows:'}
            </label>
            <select
              id="rows-per-page-absentee-report"
              name="rowsPerPage"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
              className="min-h-11 rounded-lg border border-border bg-card px-2.5 py-1 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-colors cursor-pointer"
              disabled={effectivePage <= 0}
              onClick={() => setPage((c) => Math.max(0, c - 1))}
            >
              {labels?.previous ?? 'Previous'}
            </button>
            <span className="text-xs text-text-secondary px-1">
              {labels?.pageOf
                ? labels.pageOf(effectivePage + 1, pageCount)
                : `${effectivePage + 1} / ${pageCount}`}
            </span>
            <button
              type="button"
              className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-colors cursor-pointer"
              disabled={effectivePage >= pageCount - 1}
              onClick={() => setPage((c) => Math.min(pageCount - 1, c + 1))}
            >
              {labels?.next ?? 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
