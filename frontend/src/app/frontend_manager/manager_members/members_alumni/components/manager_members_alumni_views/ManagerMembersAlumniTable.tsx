'use client';
import { ManagerMembersAlumniPaginationBar } from '@/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_views/ManagerMembersAlumniPaginationBar';
import { ManagerMembersAlumniTableRow } from '@/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_views/ManagerMembersAlumniTableRow';
import type { MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import { ArrowDown, ArrowUp, ArrowUpDown, GraduationCap, Search, X } from 'lucide-react';

export type AlumniSortField = 'id' | 'name' | 'phone' | 'leftDate' | 'duration' | 'exam' | 'currentStatus';

export interface ManagerMembersAlumniTableProps {
  filteredAlumni: MembersAlumniRow[];
  paginatedAlumni: MembersAlumniRow[];
  totalRows: number;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  yearFilter: string;
  setYearFilter: (val: string) => void;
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
  const effectivePage = Math.min(page, pageCount - 1);

  const renderSortableHeader = (field: AlumniSortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className="py-3 px-4 text-left align-middle whitespace-nowrap"
      >
        <button
          type="button"
          onClick={() => onToggleSort(field)}
          className="group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1"
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp size={14} className="text-primary font-bold shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDown size={14} className="text-primary font-bold shrink-0" aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown size={14} className="text-text-secondary group-hover:text-primary motion-safe:transition-colors shrink-0" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <>
      {/* Filter & Search Bar - Icons colored by default */}
      <div className="mgr-card p-3 sm:p-4 mb-6">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* Search Box - zero icon overlap with !pl-10 and vibrant primary search icon */}
          <div className="mgr-input-icon-wrap relative flex-1 min-w-0">
            <Search size={16} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-primary pointer-events-none" />
            <input
              type="search"
              maxLength={80}
              placeholder="Search by student name, qualified exam, or phone..."
              className="mgr-input mgr-input-with-icon !pl-10 text-xs w-full h-9"
              data-testid="manager-alumni-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value.slice(0, 80))}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-danger hover:opacity-80 rounded-full motion-safe:transition-colors"
                title="Clear search"
                aria-label="Clear search"
              >
                <X size={14} className="shrink-0 text-danger" />
              </button>
            )}
          </div>

          {/* Filter Controls Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:items-center gap-2.5 sm:gap-3">
            {/* Year Filter */}
            <div className="w-full lg:w-36">
              <select
                data-testid="manager-alumni-year-filter"
                aria-label="Filter by Year"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="mgr-select text-xs w-full h-9"
              >
                <option value="All">All Years</option>
                <option value="2026">2026 Alumni</option>
                <option value="2025">2025 Alumni</option>
                <option value="2024">2024 Alumni</option>
              </select>
            </div>

            {/* Exam Domain Filter */}
            <div className="w-full lg:w-44">
              <select
                data-testid="manager-alumni-exam-filter"
                aria-label="Filter by Exam Category"
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value)}
                className="mgr-select text-xs w-full h-9"
              >
                <option value="All">All Exam Domains</option>
                <option value="UPSC">UPSC Civil Services</option>
                <option value="Banking">Banking & Finance (SBI/RBI)</option>
                <option value="PSC">State PSC & SSC</option>
                <option value="CA">Chartered Accountancy</option>
                <option value="Technical">GATE & NEET PG</option>
              </select>
            </div>

            {/* Status Filter */}
            <div className="w-full lg:w-36">
              <select
                data-testid="manager-alumni-status-filter"
                aria-label="Filter by Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="mgr-select text-xs w-full h-9"
              >
                <option value="All">All Statuses</option>
                <option value="Cleared Exam">Cleared Exam</option>
                <option value="Employed">Employed</option>
                <option value="Higher Studies">Higher Studies</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                data-testid="manager-alumni-reset-filters"
                onClick={onResetFilters}
                className="inline-flex items-center justify-center gap-1.5 px-3 h-9 rounded-lg border border-border text-xs font-semibold text-danger hover:bg-danger-bg cursor-pointer shrink-0 col-span-full lg:col-auto w-full lg:w-auto motion-safe:transition-colors"
                title="Reset all filters"
              >
                <X size={14} className="text-danger shrink-0" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Alumni Records Table - Separate distinct columns */}
      <div className="mgr-card overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-xs sm:text-sm" data-testid="manager-alumni-table">
            <thead>
              <tr className="border-b border-border bg-surface-highlight text-xs uppercase text-text-secondary font-semibold text-left">
                {renderSortableHeader('id', 'Alumni ID')}
                {renderSortableHeader('name', 'Student Name')}
                {renderSortableHeader('phone', 'Contact Phone')}
                {renderSortableHeader('exam', 'Qualified Exam & Designation')}
                {renderSortableHeader('leftDate', 'Exit Date')}
                {renderSortableHeader('duration', 'Tenure')}
                <th scope="col" className="py-3 px-4 text-left align-middle whitespace-nowrap">Junior Advice</th>
                <th scope="col" className="py-3 px-4 text-left align-middle whitespace-nowrap">Deposit Clearance</th>
                {renderSortableHeader('currentStatus', 'Status')}
                <th scope="col" className="py-3 px-4 text-right align-middle whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAlumni.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-text-secondary text-xs sm:text-sm align-middle">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <GraduationCap size={36} className="text-primary shrink-0" />
                      <p className="font-medium">No alumni records matching the selected search query and filters.</p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={onResetFilters}
                          className="mt-1 text-xs text-primary hover:underline font-semibold"
                        >
                          Clear all filters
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
