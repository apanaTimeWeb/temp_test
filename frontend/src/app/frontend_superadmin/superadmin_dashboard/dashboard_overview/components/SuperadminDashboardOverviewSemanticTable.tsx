'use client';
import SuperadminDashboardOverviewEmptyState from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewEmptyState';
/** Responsibility: Superadmin Dashboard Semantic Table; renders an accessible, sortable, filterable table with responsive horizontal overflow and rich UI patterns. */
import { useTranslations } from 'next-intl';
import { type ReactNode } from 'react';
import { Search, X } from 'lucide-react';

import type { SemanticCellParams, SemanticColumnDef, SemanticTableProps } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewSemanticTableTypes';
import { stableRowKey } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/utils/SuperadminDashboardOverviewStableRowKey';
import { useSuperadminDashboardOverviewSemanticTableState } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/hooks/useSuperadminDashboardOverviewSemanticTableState';
import { displayValue } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/utils/SuperadminDashboardOverviewDisplayValue';
export type { SemanticCellParams, SemanticColumnDef } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewSemanticTableTypes';

function getColumnWidthClass(width?: number, minWidth?: number, field?: string): string {
  const key = (field ?? '').toLowerCase();
  if (/action|actions|operation|operations/.test(key)) return 'w-20';
  if (/status|role|priority|severity/.test(key)) return 'w-28';
  if (/date|time|created|updated|joined|lastactive|lastlogin/.test(key)) return 'w-32';
  if (/amount|price|revenue|mrr|balance|total|payment|students|count/.test(key)) return 'w-32 text-right';
  if (/^id$|_id$|id$|reference|ref$|txn/.test(key)) return 'w-24';
  if (/name|subject|title|description|message/.test(key)) return 'min-w-40';
  if (width !== undefined) return width <= 100 ? 'w-24' : width <= 140 ? 'w-28' : width <= 180 ? 'w-32' : 'w-48';
  if (minWidth !== undefined) return minWidth <= 100 ? 'min-w-24' : minWidth <= 140 ? 'min-w-32' : minWidth <= 180 ? 'min-w-40' : 'min-w-48';
  return 'min-w-32';
}

/**
 * Performs the superadmin dashboard overview semantic table operation within dashboard overview.
 */
export default function SuperadminDashboardOverviewSemanticTable<T extends object>({
  rowData,
  columnDefs,
  pagination = false,
  paginationPageSize = 10,
  className = '',
  getRowId,
  rowClassRules,
}: SemanticTableProps<T>) {
  const tCopy = useTranslations('SUPERADMIN_DASHBOARD');
  const { sort, setSort, page, setPage, filterText, setFilterText, sortedRows, pageCount, visibleRows } = useSuperadminDashboardOverviewSemanticTableState<T>({ rowData, paginationPageSize, paginationEnabled: pagination });
  const columns = (columnDefs ?? []).filter((column) => !column.hide);

  return (
    <div className={`w-full min-w-0 ${className}`} role="region" aria-label={tCopy('COPY.TABLE_ARIA_LABEL')} tabIndex={0}>
      {/* Search Filter Toolbar */}
      <div className="flex items-center justify-end border-b border-border p-3 sm:p-4 bg-surface">
        <label className="relative flex items-center text-sm text-text-secondary">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none z-10" aria-hidden="true" />
          <span className="sr-only">{tCopy('COPY.TABLE_FILTER_ROWS')}</span>
          <input
            id="dashboard-semantic-table-search"
            name="tableSearch"
            maxLength={100}
            type="search"
            value={filterText}
            onChange={(event) => { setFilterText(event.currentTarget.value); setPage(0); }}
            placeholder={tCopy('COPY.TABLE_SEARCH_PLACEHOLDER')}
            className="min-h-11 w-full sm:min-w-56 pl-9 pr-10 py-2 rounded-xl border border-border bg-input text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:ring-1 focus:ring-focus-ring outline-none motion-safe:transition-all"
            data-testid="superadmin-dashboard-dashboard-semantic-table-field-1"
          />
          {filterText && (
            <button
              type="button"
              onClick={() => { setFilterText(''); setPage(0); }}
              className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary p-1 cursor-pointer"
              title={tCopy('COPY.TABLE_CLEAR_SEARCH')}
              aria-label={tCopy('COPY.TABLE_CLEAR_SEARCH')}
            >
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </label>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="sa-semantic-table w-full border-collapse text-left text-sm">
        <thead className="bg-surface-highlight text-text-secondary whitespace-nowrap">
          <tr>
            {columns.map((column, index) => {
              const field = column.field ?? `column-${index}`;
              const canSort = column.sortable !== false && Boolean(column.field);
              const isCurrentSort = sort?.field === field;
              const ariaSort = isCurrentSort ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none';
              const sortLabel = isCurrentSort
                ? tCopy(sort.direction === 'asc' ? 'COPY.TABLE_SORT_ASCENDING' : 'COPY.TABLE_SORT_DESCENDING', { column: column.headerName ?? field })
                : tCopy('COPY.TABLE_SORT_BY', { column: column.headerName ?? field });

              return (
                <th
                  key={`${field}-${index}`}
                  scope="col"
                  aria-sort={canSort ? ariaSort : undefined}
                  className={`border-b border-border px-4 py-3.5 font-semibold text-xs uppercase tracking-wider text-text-secondary ${getColumnWidthClass(column.width, column.minWidth, field)}`}
                >
                  {canSort ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 text-left hover:text-primary-text motion-safe:transition-colors cursor-pointer"
                      onClick={() => {
                        setSort((current) => current?.field === field ? { field, direction: current.direction === 'asc' ? 'desc' : 'asc' } : { field, direction: 'asc' });
                        setPage(0);
                      }}
                      aria-label={sortLabel}
                      data-testid={`superadmin-dashboard-dashboard-semantic-table-table-sort-by-2-${String(field)}`}
                    >
                      <span>{column.headerName ?? field}</span>
                      <span className="text-primary-text font-bold">{sort?.field === field ? (sort.direction === 'asc' ? ' ↑' : ' ↓') : ''}</span>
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
              <td colSpan={Math.max(1, columns.length)} className="px-4 py-10 text-center text-text-secondary">
                {(rowData?.length ?? 0) === 0 ? <SuperadminDashboardOverviewEmptyState /> : <SuperadminDashboardOverviewEmptyState filtered />}
              </td>
            </tr>
          ) : (
            visibleRows.map((row: T, rowIndex: number) => (
              <tr
                key={getRowId ? getRowId({ data: row }) : stableRowKey(row)}
                className={`border-b border-border last:border-b-0 ${rowIndex % 2 === 0 ? 'bg-card' : 'bg-surface-zebra'} hover:bg-surface-hover motion-safe:transition-colors ${Object.entries(rowClassRules ?? {}).filter(([, matches]) => matches({ data: row })).map(([className]) => className).join(' ')}`}
              >
                {columns.map((column, index) => {
                  const field = column.field ?? `column-${index}`;
                  const raw = column.valueGetter ? column.valueGetter({ data: row, value: undefined, colDef: { field } }) : (row as unknown as Record<string, unknown>)[field];
                  const value = typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean' ? raw : raw == null ? undefined : String(raw);
                  const content = column.cellRenderer ? (column.cellRenderer as unknown as (params: SemanticCellParams<T>) => ReactNode)({ data: row, value, colDef: { field } }) : column.valueFormatter ? column.valueFormatter({ data: row, value, colDef: { field } }) : value;
                  const cellClass = typeof column.cellClass === 'function' ? column.cellClass() : column.cellClass;
                  return (
                    <td key={`${field}-${index}`} data-label={column.headerName ?? field} className={`px-4 py-3.5 align-middle ${cellClass ?? ''}`}>
                      {typeof content === 'boolean' ? tCopy(content ? 'COPY.BOOLEAN_TRUE' : 'COPY.BOOLEAN_FALSE') : displayValue(content as ReactNode)}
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
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-border bg-surface text-xs text-text-secondary">
          <span>
            {sortedRows.length === 0
              ? tCopy('COPY.TABLE_ROWS_ZERO')
              : tCopy('COPY.TABLE_ROWS_RANGE', { start: page * paginationPageSize + 1, end: Math.min((page + 1) * paginationPageSize, sortedRows.length), total: sortedRows.length })}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="min-h-11 px-3.5 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-medium"
              disabled={page === 0}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              data-testid="superadmin-dashboard-dashboard-semantic-table-table-previous-3"
            >
              {tCopy('COPY.TABLE_PREVIOUS')}
            </button>
            <button
              type="button"
              className="min-h-11 px-3.5 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-medium"
              disabled={page + 1 >= pageCount}
              onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
              data-testid="superadmin-dashboard-dashboard-semantic-table-table-next-4"
            >
              {tCopy('COPY.TABLE_NEXT')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
