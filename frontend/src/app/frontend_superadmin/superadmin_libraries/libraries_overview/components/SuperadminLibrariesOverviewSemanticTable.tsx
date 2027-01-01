'use client';
import SuperadminLibrariesOverviewEmptyState from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewEmptyState';
/** Responsibility: Superadmin Libraries Semantic Table; renders an accessible, sortable, paginated table with single-line horizontal actions and responsive controls. */
import { useTranslations } from 'next-intl';
import { type ReactNode, useState, useEffect } from 'react';
import { Search, X, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

import type { SemanticCellParams, SemanticColumnDef, SemanticTableProps } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes';
import { stableRowKey } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewStableRowKey';
import { useSuperadminLibrariesOverviewSemanticTableState } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverviewSemanticTableState';
import { displayValue } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewDisplayValue';
export type { SemanticCellParams, SemanticColumnDef } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes';

function getColumnWidthClass(width?: number, minWidth?: number, field?: string): string {
  const key = (field ?? '').toLowerCase();
  if (/action|actions|operation|operations/.test(key)) return 'min-w-[196px]';
  if (/status|role|priority|severity/.test(key)) return 'w-24';
  if (/date|time|created|updated|joined|lastactive|lastlogin/.test(key)) return 'w-24';
  if (/amount|price|revenue|mrr|balance|total|payment|students|count/.test(key)) return 'w-24 text-right';
  if (/^id$|_id$|id$|reference|ref$|txn/.test(key)) return 'w-20';
  if (/name|subject|title|description|message/.test(key)) return 'min-w-[160px]';
  if (width !== undefined) return width <= 100 ? 'w-20' : width <= 140 ? 'w-24' : width <= 180 ? 'w-28' : 'w-40';
  if (minWidth !== undefined) return minWidth <= 100 ? 'min-w-20' : minWidth <= 140 ? 'min-w-24' : minWidth <= 180 ? 'min-w-32' : 'min-w-40';
  return 'min-w-28';
}

export default function SuperadminLibrariesOverviewSemanticTable<T extends object>({
  rowData,
  columnDefs,
  pagination = false,
  paginationPageSize = 5,
  className = '',
  getRowId,
  rowClassRules,
  onRowClick,
  hideFilter = false,
  pageIndex,
  onPageChange,
}: SemanticTableProps<T>) {
  const tCopy = useTranslations('SUPERADMIN_LIBRARIES');
  const [currentPageSize, setCurrentPageSize] = useState(paginationPageSize);

  useEffect(() => {
    setCurrentPageSize(paginationPageSize);
  }, [paginationPageSize]);

  const {
    sort, setSort, setPage, filterText, setFilterText,
    sortedRows, pageCount, activePage, visibleRows,
  } = useSuperadminLibrariesOverviewSemanticTableState({
    rowData,
    paginationPageSize: currentPageSize,
    pageIndex,
    onPageChange,
    paginationEnabled: pagination,
  });

  const columns = (columnDefs ?? []).filter((column) => !column.hide);

  const startRecord = sortedRows.length === 0 ? 0 : activePage * currentPageSize + 1;
  const endRecord = Math.min((activePage + 1) * currentPageSize, sortedRows.length);

  return (
    <div className={`w-full min-w-0 ${className}`} role="region" aria-label={tCopy('COPY.TABLE_ARIA_LABEL')} tabIndex={0}>
      {!hideFilter && (
        <div className="flex items-center justify-end border-b border-border p-3 sm:p-4 bg-card">
          <label className="relative flex items-center text-sm text-text-secondary">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none z-10" />
            <span className="sr-only">{tCopy('COPY.TABLE_FILTER_ROWS')}</span>
            <input id="sup-libraries-overview-semantic-table-filter-text" name="sup-libraries-overview-semantic-table-filter-text" maxLength={100}
              type="search"
              value={filterText}
              onChange={(event) => { setFilterText(event.currentTarget.value); setPage(0); onPageChange?.(0); }}
              placeholder="Search libraries..."
              className="w-full sm:min-w-56 pl-9 pr-8 py-1.5 rounded-xl border border-border bg-input text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:ring-1 focus:ring-focus-ring outline-none motion-safe:transition-all"
              data-testid="superadmin-libraries-libraries-semantic-table-field-1"
            />
            {filterText && (
              <button
                type="button"
                onClick={() => { setFilterText(''); setPage(0); onPageChange?.(0); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-0.5"
                title="Clear search"
              >
                <X size={12} />
              </button>
            )}
          </label>
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <table className="sa-semantic-table w-full border-collapse text-left text-sm">
        <thead className="bg-surface border-b border-border text-text-secondary">
          <tr>
            {columns.map((column, index) => {
              const field = column.field ?? `column-${index}`;
              const canSort = column.sortable !== false && Boolean(column.field);
              const isCurrentSort = sort?.field === field;
              const ariaSort = isCurrentSort ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none';

              return (
                <th
                  key={field}
                  scope="col"
                  aria-sort={canSort ? ariaSort : undefined}
                  className={`border-b border-border px-2.5 py-2.5 xl:px-4 xl:py-3.5 font-bold text-xs uppercase tracking-wider text-text-secondary whitespace-normal xl:whitespace-nowrap ${getColumnWidthClass(column.width, column.minWidth, field)}`}
                >
                  {canSort ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 text-left hover:text-primary-text motion-safe:transition-colors cursor-pointer"
                      onClick={() => {
                        setSort((current) => current?.field === field ? { field, direction: current.direction === 'asc' ? 'desc' : 'asc' } : { field, direction: 'asc' });
                        setPage(0);
                        onPageChange?.(0);
                      }}
                      aria-label={tCopy('COPY.TABLE_SORT_BY', { column: column.headerName ?? field })}
                      data-testid={`superadmin-libraries-libraries-semantic-table-table-sort-by-2-${String(field)}`}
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
        <tbody className="divide-y divide-border">
          {visibleRows.length === 0 ? (
            <tr>
              <td colSpan={Math.max(1, columns.length)} className="px-4 py-12 text-center text-text-secondary">
                <SuperadminLibrariesOverviewEmptyState filtered={(rowData?.length ?? 0) !== 0 && Boolean(filterText.trim())} />
              </td>
            </tr>
          ) : (
            visibleRows.map((row: T) => (
              <tr
                key={getRowId ? getRowId({ data: row }) : stableRowKey(row)}
                onClick={() => onRowClick?.(row)}
                onKeyDown={(event) => {
                  if (onRowClick && (event.key === 'Enter' || event.key === ' ')) {
                    event.preventDefault();
                    onRowClick(row);
                  }
                }}
                tabIndex={onRowClick ? 0 : undefined}
                className={`hover:bg-surface-hover motion-safe:transition-colors ${onRowClick ? 'cursor-pointer' : ''} ${Object.entries(rowClassRules ?? {}).filter(([, matches]) => matches({ data: row })).map(([cName]) => cName).join(' ')}`}
                data-testid="superadmin-superadmin-libraries-overview-semantic-table-tr-line-43"
              >
                {columns.map((column, index) => {
                  const field = column.field ?? `column-${index}`;
                  const raw = column.valueGetter ? column.valueGetter({ data: row, value: undefined, colDef: { field } }) : (row as unknown as Record<string, unknown>)[field];
                  const value = typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean' ? raw : raw == null ? undefined : String(raw);
                  const content = column.cellRenderer ? (column.cellRenderer as unknown as (params: SemanticCellParams<T>) => ReactNode)({ data: row, value, colDef: { field } }) : column.valueFormatter ? column.valueFormatter({ data: row, value, colDef: { field } }) : value;
                  const cellClass = typeof column.cellClass === 'function' ? column.cellClass() : column.cellClass;

                  return (
                    <td key={field} data-label={column.headerName ?? field} className={`px-2.5 py-2.5 xl:px-4 xl:py-3.5 align-middle ${cellClass ?? ''}`}>
                      {typeof content === 'boolean' ? tCopy(content ? 'COPY.BOOLEAN_YES' : 'COPY.BOOLEAN_NO') : displayValue(content as ReactNode)}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      {/* ── Rich Full-Featured Interactive Pagination ── */}
      {pagination && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3.5 border-t border-border bg-surface text-xs text-text-secondary">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-medium text-text-secondary">
              {sortedRows.length === 0
                ? tCopy('COPY.TABLE_ROWS_ZERO')
                : `Showing ${startRecord} to ${endRecord} of ${sortedRows.length} libraries`}
            </span>
            <div className="flex items-center gap-1.5 ml-2">
              <span className="text-xs text-text-secondary">Per page:</span>
              <select id="sup-libraries-overview-semantic-table-current-page-size" name="sup-libraries-overview-semantic-table-current-page-size"
                aria-label="Rows per page"
                value={currentPageSize}
                onChange={(e) => {
                  const newSize = Number(e.target.value);
                  setCurrentPageSize(newSize);
                  setPage(0);
                  onPageChange?.(0);
                }}
                className="rounded-lg border border-border bg-card px-2 py-1 text-xs text-text-primary cursor-pointer focus:ring-1 focus:ring-focus-ring outline-none"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {/* First Page */}
            <button
              type="button"
              className="p-1.5 rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              disabled={activePage === 0}
              onClick={() => { setPage(0); onPageChange?.(0); }}
              title="First page"
            >
              <ChevronsLeft size={14} />
            </button>

            {/* Previous Page */}
            <button
              type="button"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer font-medium"
              disabled={activePage === 0}
              onClick={() => { const nextPage = Math.max(0, activePage - 1); setPage(nextPage); onPageChange?.(nextPage); }}
              data-testid="superadmin-libraries-libraries-semantic-table-table-previous-3"
            >
              <ChevronLeft size={13} />
              <span>{tCopy('COPY.TABLE_PREVIOUS')}</span>
            </button>

            {/* Numbered Page Buttons */}
            {Array.from({ length: pageCount }).map((_, i) => (
              <button
                key={`page-btn-${i}`}
                type="button"
                onClick={() => { setPage(i); onPageChange?.(i); }}
                className={`min-w-8 h-8 px-2 rounded-lg text-xs font-bold motion-safe:transition-all cursor-pointer ${
                  activePage === i
                    ? 'bg-primary text-on-primary shadow-card border border-border-focus'
                    : 'border border-border bg-card text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                }`}
              >
                {i + 1}
              </button>
            ))}

            {/* Next Page */}
            <button
              type="button"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer font-medium"
              disabled={activePage + 1 >= pageCount}
              onClick={() => { const nextPage = Math.min(pageCount - 1, activePage + 1); setPage(nextPage); onPageChange?.(nextPage); }}
              data-testid="superadmin-libraries-libraries-semantic-table-table-next-4"
            >
              <span>{tCopy('COPY.TABLE_NEXT')}</span>
              <ChevronRight size={13} />
            </button>

            {/* Last Page */}
            <button
              type="button"
              className="p-1.5 rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              disabled={activePage + 1 >= pageCount}
              onClick={() => { const last = Math.max(0, pageCount - 1); setPage(last); onPageChange?.(last); }}
              title="Last page"
            >
              <ChevronsRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
