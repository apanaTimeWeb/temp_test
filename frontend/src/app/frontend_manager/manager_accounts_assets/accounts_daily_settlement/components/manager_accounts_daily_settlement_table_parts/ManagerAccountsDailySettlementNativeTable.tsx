'use client';
// RESPONSIBILITY: Define or render the table structure for the components feature. It does not own backend persistence or cross-feature business logic.
// RESPONSIBILITY: Define or render the table structure for the components feature. It does not own backend persistence or cross-feature business logic.
import { displayValue } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDisplayValue';

import type { ManagerAccountsDailySettlementNativeTableProps,ManagerAccountsDailySettlementSortDirection,NativeCellParams,NativeColumn } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { ArrowDown,ArrowUp,ArrowUpDown } from 'lucide-react';
import { useMemo,useState } from 'react';
export type { NativeCellParams,NativeColumn };






/** Accessible module-owned table replacement for the unsupported AG Grid dependency. */
export default function ManagerAccountsDailySettlementNativeTable<T extends object>({ rows, columns, getRowKey, labels }: ManagerAccountsDailySettlementNativeTableProps<T>) {
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<ManagerAccountsDailySettlementSortDirection>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const sortedRows = useMemo(() => {
    if (!sortField) return rows;
    const getValue = (row: T): unknown => (row as unknown as Record<string, unknown>)[sortField];
    return [...rows].sort((a, b) => {
      const left = getValue(a); const right = getValue(b);
      const comparison = typeof left === 'number' && typeof right === 'number'
        ? left - right
        : String(left ?? '').localeCompare(String(right ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [rows, sortField, sortDirection]);
  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const visibleRows = sortedRows.slice(effectivePage * pageSize, effectivePage * pageSize + pageSize);
  const changeSort = (field: string) => {
    if (sortField === field) setSortDirection((direction) => direction === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDirection('asc'); }
    setPage(0);
  };
  const startItem = rows.length === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, rows.length);
  return <div className="w-full min-w-0">
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-left" aria-rowcount={rows.length + 1}>
        <thead><tr className="border-b border-border bg-surface-highlight text-xs uppercase text-text-secondary font-semibold">
          {columns.map((column, index) => {
            const isRightAligned = column.cellStyle?.textAlign === 'right';
            return (
              <th
                key={column.field ?? column.headerName ?? JSON.stringify(column)}
                scope="col"
                aria-sort={sortField === column.field ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
                className={`px-3 py-3 font-semibold whitespace-nowrap ${isRightAligned ? 'text-right' : 'text-left'}`}
              >
                {column.field && column.sortable !== false ? (
                  <button
                    type="button"
                    className={`group inline-flex items-center gap-1.5 ${isRightAligned ? 'justify-end w-full' : 'text-left'}`}
                    onClick={() => changeSort(String(column.field))}
                    aria-pressed={sortField === column.field}
                    aria-label={`Sort by ${column.headerName ?? column.field}, currently ${sortField === column.field ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'unsorted'}`}
                  >
                    <span>{column.headerName ?? column.field}</span>
                    {sortField === column.field ? (
                      sortDirection === 'asc' ? (
                        <ArrowUp size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" />
                      ) : (
                        <ArrowDown size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" />
                      )
                    ) : (
                      <ArrowUpDown size={14} className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-colors shrink-0" aria-hidden="true" />
                    )}
                  </button>
                ) : (
                  column.headerName ?? column.field ?? '—'
                )}
              </th>
            );
          })}
        </tr></thead>
        <tbody>{visibleRows.map((row, rowIndex) => <tr key={getRowKey(row)} className="border-b border-border last:border-0 hover:bg-surface-hover even:bg-surface-zebra h-12">
          {columns.map((column, columnIndex) => {
            const rawValue = column.field ? (row as unknown as Record<string, unknown>)[column.field] : undefined;
            const value: NativeCellParams<T>['value'] = typeof rawValue === 'string' || typeof rawValue === 'number' || typeof rawValue === 'boolean' ? rawValue : rawValue == null ? null : String(rawValue);
            const params: NativeCellParams<T> = { data: row, value };
            const content = column.cellRenderer ? column.cellRenderer(params) : column.valueFormatter ? column.valueFormatter(params) : displayValue(rawValue);
            const isRightAligned = column.cellStyle?.textAlign === 'right';
            return (
              <td
                key={column.field ?? column.headerName ?? JSON.stringify(column)}
                style={column.cellStyle}
                className={`px-3 py-3 align-middle text-sm ${isRightAligned ? 'text-right' : ''} ${typeof column.cellClass === 'function' ? column.cellClass(params) : column.cellClass ?? ''}`}
              >
                {content}
              </td>
            );
          })}
        </tr>)}</tbody>
      </table>
    </div>
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-3 py-3 text-sm text-text-secondary">
      <span>
        {(labels as { previous?: string; next?: string; range?: (s: number, e: number, t: number) => string } | undefined)?.range?.(startItem, endItem, rows.length)
          ?? `Showing ${startItem}–${endItem} of ${rows.length} results`}
      </span>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <label htmlFor="rows-per-page-daily-settlement" className="text-xs text-text-secondary whitespace-nowrap">
            Rows per page:
          </label>
          <select
            id="rows-per-page-daily-settlement"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(0);
            }}
            className="rounded-lg border border-border bg-card px-2 py-1 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-focus-ring cursor-pointer"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="px-2.5 py-1 rounded-lg border border-border text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-colors cursor-pointer"
            disabled={effectivePage <= 0}
            onClick={() => setPage((current) => Math.max(0, current - 1))}
          >
            {labels?.previous ?? 'Previous page'}
          </button>
          <span className="text-xs text-text-secondary px-1">
            Page <strong className="text-text-primary font-semibold">{effectivePage + 1}</strong> of{' '}
            <strong className="text-text-primary font-semibold">{pageCount}</strong>
          </span>
          <button
            type="button"
            className="px-2.5 py-1 rounded-lg border border-border text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-colors cursor-pointer"
            disabled={effectivePage >= pageCount - 1}
            onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
          >
            {labels?.next ?? 'Next page'}
          </button>
        </div>
      </div>
    </div>
  </div>;
}
