'use client';
import SuperadminCommunicationNoticesEmptyState from '@/app/frontend_superadmin/superadmin_communication/communication_notices/components/SuperadminCommunicationNoticesEmptyState';
/** Responsibility: Superadmin Communication Semantic Table; keep this view focused on its named module UI responsibility and delegate domain/state logic to module-owned hooks. */
/** Data-Flow: leaf-owned props or hook state -> SuperadminCommunicationNoticesSemanticTable formatting/filtering -> accessible feature presentation; persistence stays at the leaf API boundary. */
import { useTranslations } from 'next-intl';
import { type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown, Search } from 'lucide-react';

import type { SemanticCellParams, SemanticColumnDef, SemanticTableProps } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/types/SuperadminCommunicationNoticesSemanticTableTypes';
import { stableRowKey } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/utils/SuperadminCommunicationNoticesStableRowKey';
import { useSuperadminCommunicationNoticesSemanticTableState } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/hooks/useSuperadminCommunicationNoticesSemanticTableState';
import { displayValue } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/utils/SuperadminCommunicationNoticesDisplayValue';
export type { SemanticCellParams, SemanticColumnDef } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/types/SuperadminCommunicationNoticesSemanticTableTypes';

function getColumnWidthClass(width?: number, minWidth?: number, field?: string): string {
  const key = (field ?? '').toLowerCase();
  if (/action|actions|operation|operations/.test(key)) return 'w-24';
  if (/status|role|priority|severity/.test(key)) return 'w-28';
  if (/date|time|created|updated|joined|lastactive|lastlogin|validtill/.test(key)) return 'w-32';
  if (/amount|price|revenue|mrr|balance|total|payment|students|count/.test(key)) return 'w-32 text-right';
  if (/^id$|_id$|id$|reference|ref$|txn/.test(key)) return 'w-24';
  if (/name|subject|title|description|message/.test(key)) return 'min-w-40';
  if (width !== undefined) return width <= 100 ? 'w-24' : width <= 140 ? 'w-28' : width <= 180 ? 'w-32' : 'w-48';
  if (minWidth !== undefined) return minWidth <= 100 ? 'min-w-24' : minWidth <= 140 ? 'min-w-32' : minWidth <= 180 ? 'min-w-40' : 'min-w-48';
  return 'min-w-32';
}

/**
 * Performs the superadmin communication notices semantic table operation within communication notices; inputs and outputs follow the declared TypeScript contract.
 * @param parameter Input required by the declared feature contract. Declared type: SemanticTableProps<T>.
 */
export default function SuperadminCommunicationNoticesSemanticTable<T extends object>({
  rowData,
  columnDefs,
  pagination = false,
  paginationPageSize = 10,
  className = '',
  getRowId,
  rowClassRules,
}: SemanticTableProps<T>) {
  const tCopy = useTranslations('SUPERADMIN_COMMUNICATION');
  const { sort, setSort, page, setPage, filterText, setFilterText, sortedRows, pageCount, visibleRows } =
    useSuperadminCommunicationNoticesSemanticTableState({ rowData, paginationPageSize, paginationEnabled: pagination });
  const columns = (columnDefs ?? []).filter((column) => !column.hide);

  return (
    <div className={`overflow-x-auto w-full ${className}`} role="region" aria-label={tCopy('COPY.TABLE_ARIA_LABEL')} tabIndex={0}>
      <div className="flex flex-col sm:flex-row sm:justify-end border-b border-border p-3 bg-surface">
        <label className="flex flex-col sm:flex-row sm:items-center gap-2 text-sm text-text-secondary">
          <span>{tCopy('COPY.TABLE_FILTER_ROWS')}</span>
          <div className="relative">
            <Search size={14} className="text-text-secondary absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="communication-notices-table-filter"
              name="communicationNoticesTableFilter"
              maxLength={100}
              type="search"
              value={filterText}
              onChange={(event) => {
                setFilterText(event.currentTarget.value);
                setPage(0);
              }}
              className="min-h-11 w-full sm:min-w-48 rounded-xl border border-border bg-input pl-8 pr-3 py-1.5 text-xs text-text-primary focus:border-border-focus focus:outline-none"
              data-testid="superadmin-communication-communication-semantic-table-field-1"
            />
          </div>
        </label>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="sa-semantic-table w-full border-collapse text-left text-sm">
        <thead className="bg-surface text-text-secondary whitespace-nowrap">
          <tr>
            {columns.map((column, index) => {
              const field = column.field ?? `column-${index}`;
              const canSort = column.sortable !== false && Boolean(column.field);
              const isSorted = sort?.field === field;
              return (
                <th
                  key={field}
                  scope="col"
                  aria-sort={canSort ? (isSorted ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}
                  className={`border-b border-border px-4 py-3 font-semibold text-xs uppercase tracking-wider text-text-secondary ${getColumnWidthClass(column.width, column.minWidth, field)}`}
                >
                  {canSort ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 text-left font-semibold text-xs uppercase tracking-wider text-text-secondary hover:text-primary-text motion-safe:transition-colors cursor-pointer"
                      onClick={() => {
                        setSort((current) =>
                          current?.field === field ? { field, direction: current.direction === 'asc' ? 'desc' : 'asc' } : { field, direction: 'asc' }
                        );
                        setPage(0);
                      }}
                      aria-label={tCopy('COPY.TABLE_SORT_BY', { column: column.headerName ?? field })}
                      data-testid={`superadmin-communication-communication-semantic-table-table-sort-by-2-${String(field)}`}
                    >
                      <span>{column.headerName ?? field}</span>
                      {isSorted ? (
                        sort.direction === 'asc' ? <ArrowUp size={13} className="text-primary-text" /> : <ArrowDown size={13} className="text-primary-text" />
                      ) : (
                        <ArrowUpDown size={12} className="text-text-secondary hover:text-primary-text" />
                      )}
                    </button>
                  ) : (
                    column.headerName ?? field
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {visibleRows.length === 0 ? (
            <tr>
              <td colSpan={Math.max(1, columns.length)} className="px-4 py-8 text-center text-text-secondary" role="status">
                <SuperadminCommunicationNoticesEmptyState filtered />
              </td>
            </tr>
          ) : (
            visibleRows.map((row) => (
              <tr
                key={getRowId ? getRowId({ data: row }) : stableRowKey(row)}
                className={`border-b border-border last:border-b-0 hover:bg-surface-hover motion-safe:transition-colors ${Object.entries(rowClassRules ?? {})
                  .filter(([, matches]) => matches({ data: row }))
                  .map(([className]) => className)
                  .join(' ')}`}
              >
                {columns.map((column, index) => {
                  const field = column.field ?? `column-${index}`;
                  const raw = column.valueGetter
                    ? column.valueGetter({ data: row, value: undefined, colDef: { field } })
                    : (row as unknown as Record<string, unknown>)[field];
                  const value = typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean' ? raw : raw == null ? undefined : String(raw);
                  const content = column.cellRenderer
                    ? (column.cellRenderer as unknown as (params: SemanticCellParams<T>) => ReactNode)({ data: row, value, colDef: { field } })
                    : column.valueFormatter
                    ? column.valueFormatter({ data: row, value, colDef: { field } })
                    : value;
                  const cellClass = typeof column.cellClass === 'function' ? column.cellClass() : column.cellClass;
                  return (
                    <td key={field} data-label={column.headerName ?? field} className={`px-4 py-3 align-middle text-text-primary ${cellClass ?? ''}`}>
                      {displayValue(content as ReactNode)}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      {pagination && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border bg-surface text-xs sm:text-sm text-text-secondary">
          <span>
            {sortedRows.length === 0
              ? tCopy('COPY.TABLE_ROWS_ZERO')
              : tCopy('COPY.TABLE_ROWS_RANGE', {
                  start: page * paginationPageSize + 1,
                  end: Math.min((page + 1) * paginationPageSize, sortedRows.length),
                  total: sortedRows.length,
                })}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-info-bg text-info-text hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold motion-safe:transition-all cursor-pointer"
              disabled={page === 0}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              data-testid="superadmin-communication-communication-semantic-table-table-previous-3"
            >
              <ChevronLeft size={14} />
              <span>{tCopy('COPY.TABLE_PREVIOUS')}</span>
            </button>

            {/* Page number buttons */}
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, pageCount) }, (_, idx) => idx).map((pageIndex) => (
                <button
                  key={`page-${pageIndex + 1}`}
                  type="button"
                  aria-current={page === pageIndex ? 'page' : undefined}
                  onClick={() => setPage(pageIndex)}
                  className={`min-w-11 min-h-11 rounded-lg text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                    page === pageIndex ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  {pageIndex + 1}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-info-bg text-info-text hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold motion-safe:transition-all cursor-pointer"
              disabled={page + 1 >= pageCount}
              onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
              data-testid="superadmin-communication-communication-semantic-table-table-next-4"
            >
              <span>{tCopy('COPY.TABLE_NEXT')}</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
