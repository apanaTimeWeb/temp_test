'use client';
// RESPONSIBILITY: Accessible sortable, paginated table with sticky header and mobile card-stack support.
import type {
  ManagerAccountsExpensesNativeTableProps,
  ManagerAccountsExpensesSortDirection,
  NativeCellParams,
  NativeColumn,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { displayValue } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesDisplayValue';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useMemo, useState } from 'react';

export type { NativeCellParams, NativeColumn };

export default function ManagerAccountsExpensesNativeTable<T extends object>({
  rows,
  columns,
  getRowKey,
  labels,
  renderMobileCard,
}: ManagerAccountsExpensesNativeTableProps<T>) {
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<ManagerAccountsExpensesSortDirection>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const sortedRows = useMemo(() => {
    if (!sortField) return rows;
    const getValue = (row: T): unknown => (row as unknown as Record<string, unknown>)[sortField];
    return [...rows].sort((a, b) => {
      const left = getValue(a);
      const right = getValue(b);
      const comparison = typeof left === 'number' && typeof right === 'number'
        ? left - right
        : String(left ?? '').localeCompare(String(right ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [rows, sortField, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const visibleRows = sortedRows.slice(effectivePage * pageSize, effectivePage * pageSize + pageSize);
  const rangeStart = rows.length === 0 ? 0 : effectivePage * pageSize + 1;
  const rangeEnd = Math.min((effectivePage + 1) * pageSize, rows.length);

  const changeSort = (field: string) => {
    if (sortField === field) setSortDirection((dir) => (dir === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDirection('asc');
    }
    setPage(0);
  };

  return (
    <div className="w-full min-w-0">
      {renderMobileCard && (
        <div className="md:hidden space-y-3">
          {visibleRows.map((row) => (
            <div key={getRowKey(row)}>{renderMobileCard(row)}</div>
          ))}
        </div>
      )}

      <div className={renderMobileCard ? 'hidden md:block w-full overflow-x-auto max-h-[28rem] overflow-y-auto' : 'w-full overflow-x-auto max-h-[28rem] overflow-y-auto'}>
        <table className="w-full border-collapse text-left" aria-rowcount={rows.length + 1}>
          <thead className="sticky top-0 z-10 bg-surface-highlight">
            <tr className="border-b border-border text-xs uppercase text-text-secondary font-semibold">
              {columns.map((column, colIdx) => {
                const isSorted = sortField === column.field;
                const dirText = isSorted ? (sortDirection === 'asc' ? labels.sortAsc : labels.sortDesc) : labels.sortNone;
                const colKey = column.field ?? column.headerName ?? `col-${colIdx}`;
                return (
                  <th
                    key={colKey}
                    scope="col"
                    aria-sort={isSorted ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={`px-3 py-3 font-semibold whitespace-nowrap ${column.align === 'right' ? 'text-right' : 'text-left'}`}
                  >
                    {column.field && column.sortable !== false ? (
                      <button
                        type="button"
                        className="group inline-flex min-h-11 items-center gap-1.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                        onClick={() => changeSort(String(column.field))}
                        aria-label={labels.sortByLabel(column.headerName ?? column.field, dirText)}
                        aria-pressed={isSorted}
                      >
                        <span>{column.headerName ?? column.field}</span>
                        {isSorted ? (
                          sortDirection === 'asc' ? (
                            <ArrowUp size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />
                          ) : (
                            <ArrowDown size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown size={18} strokeWidth={2} className="text-text-secondary opacity-50 group-hover:opacity-100 shrink-0" aria-hidden="true" />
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
              <tr key={getRowKey(row)} className="border-b border-border last:border-0 hover:bg-surface-hover even:bg-surface-zebra">
                {columns.map((column, colIdx) => {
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
                  const colKey = column.field ?? column.headerName ?? `col-${colIdx}`;
                  const extraClass = typeof column.cellClass === 'function' ? column.cellClass(params) : column.cellClass ?? '';
                  return (
                    <td key={colKey} className={`px-3 py-2.5 align-middle text-sm ${extraClass}`}>
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-3 py-3 mt-2 text-xs text-text-secondary">
        <span>{labels.showingRange(rangeStart, rangeEnd, rows.length)}</span>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="rows-per-page-manageraccountsexpensesnativetable" className="text-xs text-text-secondary whitespace-nowrap">
              {labels.rowsPerPage}
            </label>
            <select
              id="rows-per-page-manageraccountsexpensesnativetable"
              name="rowsPerPage"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
              className="min-h-11 rounded-lg border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              disabled={effectivePage <= 0}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
            >
              {labels.previous}
            </button>
            <span className="text-xs text-text-secondary px-1 whitespace-nowrap">
              {labels.pageOf(effectivePage + 1, pageCount)}
            </span>
            <button
              type="button"
              className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              disabled={effectivePage >= pageCount - 1}
              onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
            >
              {labels.next}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
