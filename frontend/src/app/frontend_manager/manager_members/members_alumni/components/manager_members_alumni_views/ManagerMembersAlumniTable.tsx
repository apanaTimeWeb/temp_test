'use client';

import { ManagerMembersAlumniPaginationBar } from '@/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_views/ManagerMembersAlumniPaginationBar';
import { ManagerMembersAlumniTableRow } from '@/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_views/ManagerMembersAlumniTableRow';
import type { MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import { ArrowDown, ArrowUp, ArrowUpDown, GraduationCap, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

export type AlumniSortField = 'id' | 'name' | 'phone' | 'leftDate' | 'duration' | 'exam' | 'currentStatus';

export interface ManagerMembersAlumniTableProps {
  filteredAlumni: MembersAlumniRow[];
  paginatedAlumni: MembersAlumniRow[];
  totalRows: number;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  yearFilter: string;
  setYearFilter: (val: string) => void;
  yearOptions?: string[];
  examFilter: string;
  setExamFilter: (val: string) => void;
  statusFilter: string;
  setStatusFilter: (val: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  sortField: AlumniSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: AlumniSortField) => void;
  page: number;
  pageSize: number;
  pageCount: number;
  startItem: number;
  endItem: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange: (newPageSize: number) => void;
  onDeleteAlumni?: (id: string) => void;
}

export function ManagerMembersAlumniTable({
  filteredAlumni,
  paginatedAlumni,
  totalRows,
  searchQuery,
  setSearchQuery,
  yearFilter,
  setYearFilter,
  yearOptions = [],
  examFilter,
  setExamFilter,
  statusFilter,
  setStatusFilter,
  hasActiveFilters,
  onResetFilters,
  sortField,
  sortDirection,
  onToggleSort,
  page,
  pageSize,
  pageCount,
  startItem,
  endItem,
  onPageChange,
  onPageSizeChange,
  onDeleteAlumni,
}: ManagerMembersAlumniTableProps) {
  const tManagerUi = useTranslations('manager.manager_alumni.ui');
  const effectivePage = Math.min(page, pageCount - 1);

  const renderSortableHeader = (field: AlumniSortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className="py-2 px-4 text-left align-middle whitespace-nowrap"
      >
        <button
          type="button"
          onClick={() => onToggleSort(field)}
          className="group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1"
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
            <ArrowUpDown size={14} className="text-text-secondary group-hover:text-text-primary motion-safe:transition-colors shrink-0" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <>
      <div className="mgr-card p-3 sm:p-4 mb-6">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          <div className="mgr-input-icon-wrap relative flex-1 min-w-0">
            <Search size={16} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" aria-hidden="true" />
            <input
              id="manager-alumni-search"
              name="search"
              type="search"
              maxLength={80}
              placeholder={tManagerUi('search_alumni_placeholder')}
              aria-label={tManagerUi('search_alumni_placeholder')}
              className="mgr-input mgr-input-with-icon !pl-10 !pr-11 text-xs w-full min-h-11"
              data-testid="manager-alumni-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value.slice(0, 80))}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center text-danger-text hover:opacity-80 rounded-full motion-safe:transition-colors"
                title={tManagerUi('clear_search_label')}
                aria-label={tManagerUi('clear_search_label')}
              >
                <X size={14} className="shrink-0 text-danger-text" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:items-center gap-2.5 sm:gap-3">
            <div className="w-full lg:w-36">
              <select
                id="manager-alumni-year-filter"
                name="yearFilter"
                data-testid="manager-alumni-year-filter"
                aria-label={tManagerUi('filter_by_year_label')}
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="mgr-select text-xs w-full min-h-11"
              >
                <option value="All">{tManagerUi('all_years_option')}</option>
                {yearOptions.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            <div className="w-full lg:w-44">
              <select
                id="manager-alumni-exam-filter"
                name="examFilter"
                data-testid="manager-alumni-exam-filter"
                aria-label={tManagerUi('filter_by_exam_label')}
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value)}
                className="mgr-select text-xs w-full min-h-11"
              >
                <option value="All">{tManagerUi('all_exams_option')}</option>
                <option value="UPSC">UPSC Civil Services</option>
                <option value="Banking">Banking &amp; Finance (SBI/RBI)</option>
                <option value="PSC">State PSC &amp; SSC</option>
                <option value="CA">Chartered Accountancy</option>
                <option value="Technical">GATE &amp; NEET PG</option>
              </select>
            </div>

            <div className="w-full lg:w-36">
              <select
                id="manager-alumni-status-filter"
                name="statusFilter"
                data-testid="manager-alumni-status-filter"
                aria-label={tManagerUi('filter_by_status_label')}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="mgr-select text-xs w-full min-h-11"
              >
                <option value="All">{tManagerUi('all_statuses_option')}</option>
                <option value="Cleared Exam">{tManagerUi('status_cleared_exam')}</option>
                <option value="Employed">{tManagerUi('status_employed')}</option>
                <option value="Higher Studies">{tManagerUi('status_higher_studies')}</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                data-testid="manager-alumni-reset-filters"
                onClick={onResetFilters}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 rounded-lg border border-border text-xs font-semibold text-danger-text hover:bg-danger-bg cursor-pointer shrink-0 col-span-full lg:col-auto w-full lg:w-auto motion-safe:transition-colors"
                title={tManagerUi('reset_filters_label')}
              >
                <X size={14} className="text-danger-text shrink-0" aria-hidden="true" />
                <span>{tManagerUi('reset_label')}</span>
              </button>
            )}
          </div>
        </div>
        <div role="status" aria-live="polite" className="mt-2 text-xs text-text-secondary">
          {tManagerUi('alumni_loaded_status', { count: filteredAlumni.length })}
        </div>
      </div>

      <div className="mgr-card overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-xs sm:text-sm" data-testid="manager-alumni-table">
            <thead>
              <tr className="border-b border-border bg-surface-highlight text-xs uppercase text-text-secondary font-semibold text-left">
                {renderSortableHeader('id', tManagerUi('col_alumni_id'))}
                {renderSortableHeader('name', tManagerUi('col_student_name'))}
                {renderSortableHeader('phone', tManagerUi('col_phone'))}
                {renderSortableHeader('exam', tManagerUi('col_exam_designation'))}
                {renderSortableHeader('leftDate', tManagerUi('col_exit_date'))}
                {renderSortableHeader('duration', tManagerUi('col_tenure'))}
                <th scope="col" className="py-3 px-4 text-left align-middle whitespace-nowrap">{tManagerUi('col_junior_advice')}</th>
                <th scope="col" className="py-3 px-4 text-left align-middle whitespace-nowrap">{tManagerUi('col_deposit_clearance')}</th>
                {renderSortableHeader('currentStatus', tManagerUi('col_status'))}
                <th scope="col" className="py-3 px-4 text-right align-middle whitespace-nowrap">{tManagerUi('col_actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredAlumni.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-text-secondary text-xs sm:text-sm align-middle">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <GraduationCap size={36} className="text-primary-text shrink-0" aria-hidden="true" />
                      <p className="font-medium">{tManagerUi('empty_alumni_message')}</p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={onResetFilters}
                          className="mt-1 min-h-11 px-3 text-xs text-primary-text hover:underline font-semibold"
                        >
                          {tManagerUi('clear_all_filters_label')}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedAlumni.map((alumnus) => (
                  <ManagerMembersAlumniTableRow key={alumnus.id} alumnus={alumnus} onDeleteAlumni={onDeleteAlumni} />
                ))
              )}
            </tbody>
          </table>
        </div>
        <ManagerMembersAlumniPaginationBar
          startItem={startItem}
          endItem={endItem}
          totalRows={totalRows}
          pageSize={pageSize}
          effectivePage={effectivePage}
          pageCount={pageCount}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </div>
    </>
  );
}
