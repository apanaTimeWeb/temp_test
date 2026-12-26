'use client';
// RESPONSIBILITY: Renders accessible sortable, paginated daily settlement table on desktop and card-stack on mobile (<768px).

import {
  SETTLEMENT_ALLOWED_PAGE_SIZES,
  SETTLEMENT_DEFAULT_PAGE_SIZE,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import type {
  ManagerAccountsDailySettlementNativeTableProps,
  ManagerAccountsDailySettlementSortDirection,
  NativeCellParams,
  NativeColumn,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { displayValue } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDisplayValue';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useMemo, useState } from 'react';

export type { NativeCellParams, NativeColumn };

function renderCellContent<T extends object>(column: NativeColumn<T>, row: T) {
  const rawValue = column.field ? (row as Record<string, unknown>)[column.field] : undefined;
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
  return { content, params };
}

/** Accessible module-owned table with desktop horizontal scroll, sticky header, and mobile card-stack layout. */
export default function ManagerAccountsDailySettlementNativeTable<T extends object>({
  rows,
  columns,
  getRowKey,
  labels,
}: ManagerAccountsDailySettlementNativeTableProps<T>) {
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<ManagerAccountsDailySettlementSortDirection>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<number>(SETTLEMENT_DEFAULT_PAGE_SIZE);

  const sortedRows = useMemo(() => {
    if (!sortField) return rows;
    const getValue = (row: T): unknown => (row as Record<string, unknown>)[sortField];
    return [...rows].sort((a, b) => {
      const left = getValue(a);
      const right = getValue(b);
      const comparison =
        typeof left === 'number' && typeof right === 'number'
          ? left - right
          : String(left ?? '').localeCompare(String(right ?? ''), undefined, {
              numeric: true,
              sensitivity: 'base',
            });
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [rows, sortField, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const visibleRows = sortedRows.slice(effectivePage * pageSize, effectivePage * pageSize + pageSize);

  const changeSort = (field: string) => {
    if (sortField === field) {
      setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
    setPage(0);
  };

  const startItem = rows.length === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, rows.length);

  const primaryCol = columns.find((c) => c.mobilePrimary) ?? columns[0];
  const statusCol = columns.find((c) => c.mobileStatus);
  const actionCol = columns.find((c) => c.mobileAction);
  const detailCols = columns.filter(
    (c) => c !== primaryCol && c !== statusCol && c !== actionCol,
  );

  const ascendingLabel = labels?.ascending ?? 'ascending';
  const descendingLabel = labels?.descending ?? 'descending';
  const unsortedLabel = labels?.unsorted ?? 'unsorted';

  return (
    <div className="w-full min-w-0">
      {/* Mobile Card-Stack (<768px) preserving every column and action */}
      <div className="space-y-3 md:hidden" data-testid="daily-settlement-mobile-cards">
        {visibleRows.map((row) => (
          <article
            key={getRowKey(row)}
            className="rounded-xl border border-border bg-card p-4 shadow-card space-y-3"
          >
            <div className="flex items-start justify-between gap-2 border-b border-border pb-2.5">
              <div className="min-w-0">
                {primaryCol ? renderCellContent(primaryCol, row).content : null}
              </div>
              {statusCol ? <div className="shrink-0">{renderCellContent(statusCol, row).content}</div> : null}
            </div>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
              {detailCols.map((col, idx) => (
                <div key={col.field ?? col.headerName ?? String(idx)} className="min-w-0">
                  <dt className="text-text-secondary font-medium">{col.headerName ?? col.field ?? '—'}</dt>
                  <dd className="mt-0.5 break-words">{renderCellContent(col, row).content}</dd>
                </div>
              ))}
            </dl>
            {actionCol ? (
              <div className="pt-2 border-t border-border print:hidden">
                {renderCellContent(actionCol, row).content}
              </div>
            ) : null}
          </article>
        ))}
      </div>

      {/* Desktop / Tablet Data Table (>=768px) */}
      <div className="hidden md:block w-full overflow-x-auto">
        <table className="w-full border-collapse text-left" aria-rowcount={rows.length + 1}>
          <thead>
            <tr className="sticky top-0 z-10 border-b border-border bg-surface-highlight text-xs uppercase text-text-secondary font-semibold">
              {columns.map((column, idx) => {
                const isRightAligned = column.align === 'right';
                const currentDir =
                  sortField === column.field
                    ? sortDirection === 'asc'
                      ? ascendingLabel
                      : descendingLabel
                    : unsortedLabel;
                const colLabel = column.headerName ?? column.field ?? '—';
                return (
                  <th
                    key={column.field ?? column.headerName ?? String(idx)}
                    scope="col"
                    aria-sort={
                      sortField === column.field
                        ? sortDirection === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : undefined
                    }
                    className={`px-3 py-3 font-semibold whitespace-nowrap ${
                      isRightAligned ? 'text-right' : 'text-left'
                    }`}
                  >
                    {column.field && column.sortable !== false ? (
                      <button
                        type="button"
                        className={`group inline-flex min-h-11 items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-md px-1 ${
                          isRightAligned ? 'justify-end w-full' : 'text-left'
                        }`}
                        onClick={() => changeSort(String(column.field))}
                        aria-pressed={sortField === column.field}
                        aria-label={
                          labels?.sortBy
                            ? labels.sortBy(colLabel, currentDir)
                            : `Sort by ${colLabel}, currently ${currentDir}`
                        }
                      >
                        <span>{colLabel}</span>
                        {sortField === column.field ? (
                          sortDirection === 'asc' ? (
                            <ArrowUp size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
                          ) : (
                            <ArrowDown size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown
                            size={18}
                            strokeWidth={2}
                            className="text-text-secondary group-hover:text-text-primary motion-safe:transition-colors shrink-0"
                            aria-hidden="true"
                          />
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
              <tr
                key={getRowKey(row)}
                className="border-b border-border last:border-0 hover:bg-surface-hover even:bg-surface-zebra min-h-12"
              >
                {columns.map((column, idx) => {
                  const { content, params } = renderCellContent(column, row);
                  const isRightAligned = column.align === 'right';
                  return (
                    <td
                      key={column.field ?? column.headerName ?? String(idx)}
                      className={`px-3 py-3 align-middle text-sm ${
                        isRightAligned ? 'text-right' : 'text-left'
                      } ${
                        typeof column.cellClass === 'function'
                          ? column.cellClass(params)
                          : column.cellClass ?? ''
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

      {/* Pagination Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-3 py-3 text-xs text-text-secondary print:hidden">
        <span>
          {labels?.range
            ? labels.range(startItem, endItem, rows.length)
            : `Showing ${startItem}–${endItem} of ${rows.length} results`}
        </span>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <div className="flex items-center gap-1.5">
            <label htmlFor="rows-per-page-daily-settlement" className="text-xs text-text-secondary whitespace-nowrap">
              {labels?.rowsPerPage ?? 'Rows per page:'}
            </label>
            <select
              id="rows-per-page-daily-settlement"
              name="rowsPerPage"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
              className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {SETTLEMENT_ALLOWED_PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-colors"
              disabled={effectivePage <= 0}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
            >
              {labels?.previous ?? 'Previous page'}
            </button>
            <span className="text-xs text-text-secondary px-1 whitespace-nowrap">
              {labels?.pageOf
                ? labels.pageOf(effectivePage + 1, pageCount)
                : `Page ${effectivePage + 1} of ${pageCount}`}
            </span>
            <button
              type="button"
              className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-colors"
              disabled={effectivePage >= pageCount - 1}
              onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
            >
              {labels?.next ?? 'Next page'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
