'use client';
import type { GroupBatchDisplayStatus } from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.api';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Eye, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

export type GroupSortField = 'batchId' | 'batchName' | 'date' | 'count' | 'shift' | 'status';

export interface RecentGroupAdmission {
  batchId: string;
  batchName: string;
  date: string;
  count: number;
  shift: string;
  status: GroupBatchDisplayStatus;
}

function formatShortBatchCode(batchId: string): string {
  const compact = batchId.replaceAll('-', '');
  return compact.length > 12 ? `GRP-${compact.slice(0, 8).toUpperCase()}` : batchId;
}

function getBatchStatusBadgeClass(status: GroupBatchDisplayStatus): string {
  if (status === 'Cancelled') return 'bg-danger-bg text-danger-text';
  if (status === 'Pending') return 'bg-warning-bg text-warning-text';
  return 'bg-success-bg text-success-text';
}

interface ManagerMembersGroupAdmissionRecentGroupsTableProps {
  recentGroups: RecentGroupAdmission[];
  paginatedGroups: RecentGroupAdmission[];
  filteredGroups: RecentGroupAdmission[];
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  sortField: GroupSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: GroupSortField) => void;
  totalRows: number;
  effectivePage: number;
  pageCount: number;
  pageSize: number;
  startItem: number;
  endItem: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange: (newPageSize: number) => void;
  onSelectBatch?: (batchId: string) => void;
}

export function ManagerMembersGroupAdmissionRecentGroupsTable({
  paginatedGroups,
  filteredGroups,
  searchQuery,
  setSearchQuery,
  sortField,
  sortDirection,
  onToggleSort,
  totalRows,
  effectivePage,
  pageCount,
  pageSize,
  startItem,
  endItem,
  onPageChange,
  onPageSizeChange,
  onSelectBatch,
}: ManagerMembersGroupAdmissionRecentGroupsTableProps) {
  const tManagerUi = useTranslations('manager.manager_group_admission.ui');

  const renderSortableHeader = (field: GroupSortField, label: string, align: 'left' | 'center' = 'left') => {
    const isActive = sortField === field;
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className={`py-3 px-4 ${align === 'center' ? 'text-center' : 'text-left'}`}
      >
        <button
          type="button"
          onClick={() => onToggleSort(field)}
          className={`group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 ${align === 'center' ? 'mx-auto' : ''}`}
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp size={14} className="text-primary-text font-bold shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDown size={14} className="text-primary-text font-bold shrink-0" aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown size={14} className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-colors shrink-0" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <div className="mgr-card p-4 sm:p-6 mt-6 sm:mt-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
        <div>
          <h3 className="font-bold text-base sm:text-lg text-primary-text">{tManagerUi('recent_group_admissions')}</h3>
          <span className="text-xs text-text-secondary">{totalRows} {totalRows === 1 ? 'batch' : 'batches'} enrolled</span>
        </div>
        <div className="mgr-input-icon-wrap w-full sm:w-72">
          <Search size={15} className="mgr-input-icon text-text-secondary pointer-events-none" />
          <input
            id="group-admissions-search"
            name="groupAdmissionsSearch"
            type="search"
            maxLength={80}
            placeholder="Search batch name, ID, or shift..."
            className="mgr-input mgr-input-with-icon !pl-10 text-xs w-full"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value.slice(0, 80))}
          />
        </div>
      </div>
      <div className="overflow-x-auto w-full">
        <table className="w-full text-xs sm:text-sm min-w-[640px]">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-surface-highlight text-xs text-text-secondary uppercase font-semibold text-left">
              {renderSortableHeader('batchId', 'Batch ID')}
              {renderSortableHeader('batchName', 'Batch / Group Name')}
              {renderSortableHeader('date', 'Date')}
              {renderSortableHeader('count', 'Students Count', 'center')}
              {renderSortableHeader('shift', 'Shift')}
              {renderSortableHeader('status', 'Status')}
              {onSelectBatch && <th scope="col" className="py-3 px-4 text-right">Details</th>}
            </tr>
          </thead>
          <tbody>
            {filteredGroups.length === 0 ? (
              <tr>
                <td colSpan={onSelectBatch ? 7 : 6} className="py-10 text-center text-text-secondary text-xs">
                  No group admission batches match your search criteria.
                </td>
              </tr>
            ) : (
              paginatedGroups.map((group) => (
                <tr
                  key={group.batchId}
                  onClick={() => onSelectBatch?.(group.batchId)}
                  className={`border-b border-border hover:bg-surface-hover${onSelectBatch ? ' cursor-pointer' : ''}`}
                >
                  <td className="py-3 px-4 font-mono font-bold text-primary-text whitespace-nowrap" title={group.batchId}>
                    {formatShortBatchCode(group.batchId)}
                  </td>
                  <td className="py-3 px-4 font-semibold text-primary-text">{group.batchName}</td>
                  <td className="py-3 px-4 text-text-secondary whitespace-nowrap">{group.date}</td>
                  <td className="py-3 px-4 text-center">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-subtle text-primary-text">
                      {group.count} Students
                    </span>
                  </td>
                  <td className="py-3 px-4 text-text-secondary">{group.shift}</td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${getBatchStatusBadgeClass(group.status)}`}>
                      {group.status}
                    </span>
                  </td>
                  {onSelectBatch && (
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBatch(group.batchId);
                        }}
                        aria-label={`View details for ${group.batchName}`}
                        data-testid={`manager-group-detail-btn-${group.batchId}`}
                        className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-surface text-xs font-medium text-primary-text hover:bg-surface-hover"
                      >
                        <Eye size={14} aria-hidden="true" />
                        <span>View</span>
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {totalRows > 0 && (
        <div className="border-t border-border mt-4 pt-3 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-text-secondary">
          <span>
            Showing {startItem}–{endItem} of {totalRows} batch records
          </span>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <div className="flex items-center gap-1.5">
              <label htmlFor="group-admissions-rows-per-page" className="text-xs text-text-secondary whitespace-nowrap">
                Rows per page:
              </label>
              <select name="group_admissions_rows_per_page"
                id="group-admissions-rows-per-page"
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="rounded border border-border bg-input px-2 py-1 text-xs text-primary-text"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={effectivePage === 0}
                onClick={() => onPageChange(effectivePage - 1)}
                className="mgr-btn mgr-btn-secondary min-h-11 py-1 px-2.5 text-xs flex items-center gap-1 disabled:opacity-40"
              >
                <ChevronLeft size={14} className="text-text-secondary" />
                <span>Previous</span>
              </button>
              <span className="text-xs font-medium text-primary-text">
                Page {effectivePage + 1} of {pageCount}
              </span>
              <button
                type="button"
                disabled={effectivePage >= pageCount - 1}
                onClick={() => onPageChange(effectivePage + 1)}
                className="mgr-btn mgr-btn-secondary min-h-11 py-1 px-2.5 text-xs flex items-center gap-1 disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight size={14} className="text-text-secondary" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

