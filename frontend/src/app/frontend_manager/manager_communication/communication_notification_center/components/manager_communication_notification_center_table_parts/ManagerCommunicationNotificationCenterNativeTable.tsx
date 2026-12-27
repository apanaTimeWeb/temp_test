'use client';
// RESPONSIBILITY: Accessible responsive table with sticky header, mobile cards, sorting, and localized pagination.

import { MANAGER_NOTIFICATION_PAGE_SIZES } from '@/app/frontend_manager/manager_communication/communication_notification_center/constants/ManagerCommunicationNotificationCenterConstants';
import type {
  ManagerCommunicationNotificationCenterNativeTableProps,
  ManagerCommunicationNotificationCenterSortDirection,
  NativeCellParams,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { displayValue } from '@/lib/display_value';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useMemo, useState } from 'react';

export default function ManagerCommunicationNotificationCenterNativeTable<T extends object>({
  rows,
  columns,
  getRowKey,
  labels,
}: ManagerCommunicationNotificationCenterNativeTableProps<T>) {
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<ManagerCommunicationNotificationCenterSortDirection>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<number>(MANAGER_NOTIFICATION_PAGE_SIZES[0]);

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

  const renderCell = (row: T, column: (typeof columns)[number]) => {
    const rawValue = column.field ? (row as unknown as Record<string, unknown>)[column.field] : undefined;
    const value: NativeCellParams<T>['value'] =
      typeof rawValue === 'string' || typeof rawValue === 'number' || typeof rawValue === 'boolean'
        ? rawValue
        : rawValue == null
          ? null
          : String(rawValue);
    const params: NativeCellParams<T> = { data: row, value };
    return column.cellRenderer
      ? column.cellRenderer(params)
      : column.valueFormatter
        ? column.valueFormatter(params)
        : displayValue(rawValue);
  };

  const start = rows.length === 0 ? 0 : effectivePage * pageSize + 1;
  const end = Math.min((effectivePage + 1) * pageSize, rows.length);

  return (
    <div className="w-full min-w-0">
      <div className="md:hidden divide-y divide-border">
        {visibleRows.map((row) => (
          <div key={getRowKey(row)} className="p-4 space-y-2.5">
            {columns.map((column) => (
              <div
                key={column.field ?? column.headerName ?? 'col'}
                className="flex items-start justify-between gap-3 text-xs"
              >
                <span className="font-semibold text-text-secondary shrink-0">
                  {column.headerName ?? column.field ?? '—'}
                </span>
                <div className="min-w-0 text-right">{renderCell(row, column)}</div>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="hidden md:block w-full overflow-x-auto">
        <table className="w-full border-collapse text-left" aria-rowcount={rows.length + 1}>
          <thead className="sticky top-0 z-10 bg-surface">
            <tr className="border-b border-border text-xs uppercase text-text-secondary font-semibold">
              {columns.map((column) => {
                const isSorted = sortField === column.field;
                const dirLabel = isSorted
                  ? sortDirection === 'asc'
                    ? labels?.sortedAsc ?? 'ascending'
                    : labels?.sortedDesc ?? 'descending'
                  : labels?.unsorted ?? 'unsorted';
                return (
                  <th
                    key={column.field ?? column.headerName ?? 'col'}
                    scope="col"
                    aria-sort={isSorted ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
                    className="px-3 py-3 font-semibold whitespace-nowrap"
                  >
                    {column.field && column.sortable !== false ? (
                      <button
                        type="button"
                        className="group inline-flex min-h-11 items-center gap-1.5 text-left cursor-pointer"
                        onClick={() => changeSort(String(column.field))}
                        aria-label={
                          labels?.sortBy
                            ? labels.sortBy(column.headerName ?? column.field, dirLabel)
                            : `${column.headerName ?? column.field} (${dirLabel})`
                        }
                      >
                        <span>{column.headerName ?? column.field}</span>
                        {isSorted ? (
                          sortDirection === 'asc' ? (
                            <ArrowUp size={14} className="text-text-primary shrink-0" aria-hidden="true" />
                          ) : (
                            <ArrowDown size={14} className="text-text-primary shrink-0" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown
                            size={14}
                            className="text-text-secondary opacity-50 group-hover:opacity-100 motion-safe:transition-opacity shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    ) : (
                      column.headerName ?? column.field ?? '—'
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr key={getRowKey(row)} className="border-b border-border last:border-0 hover:bg-surface-hover h-12">
                {columns.map((column) => {
                  const rawValue = column.field ? (row as unknown as Record<string, unknown>)[column.field] : undefined;
                  const value: NativeCellParams<T>['value'] =
                    typeof rawValue === 'string' || typeof rawValue === 'number' || typeof rawValue === 'boolean'
                      ? rawValue
                      : rawValue == null
                        ? null
                        : String(rawValue);
                  const params: NativeCellParams<T> = { data: row, value };
                  return (
                    <td
                      key={column.field ?? column.headerName ?? 'col'}
                      className={`px-3 py-3 align-middle text-sm ${
                        typeof column.cellClass === 'function' ? column.cellClass(params) : column.cellClass ?? ''
                      }`}
                    >
                      {renderCell(row, column)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-3 py-3 text-xs sm:text-sm text-text-secondary">
        <span>
          {labels?.range ? labels.range(start, end, rows.length) : `${start}–${end} / ${rows.length}`}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <label htmlFor="mnc-rows-per-page" className="text-xs text-text-secondary whitespace-nowrap">
              {labels?.rowsPerPage ?? 'Rows:'}
            </label>
            <select
              id="mnc-rows-per-page"
              name="rowsPerPage"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
              className="min-h-11 rounded-lg border border-border bg-surface px-2.5 text-xs text-text-primary"
            >
              {MANAGER_NOTIFICATION_PAGE_SIZES.map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-1.5 rounded-lg font-semibold text-xs text-text-primary bg-transparent border border-border hover:bg-surface-hover disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              disabled={effectivePage <= 0}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
            >
              {labels?.previous}
            </button>
            <span className="text-xs text-text-secondary px-1 whitespace-nowrap">
              {labels?.pageOf ? labels.pageOf(effectivePage + 1, pageCount) : `${effectivePage + 1} / ${pageCount}`}
            </span>
            <button
              type="button"
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-1.5 rounded-lg font-semibold text-xs text-text-primary bg-transparent border border-border hover:bg-surface-hover disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              disabled={effectivePage >= pageCount - 1}
              onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
            >
              {labels?.next}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
