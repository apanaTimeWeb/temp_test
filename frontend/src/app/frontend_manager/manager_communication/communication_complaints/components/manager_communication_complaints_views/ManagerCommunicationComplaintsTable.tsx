'use client';

import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { ManagerCommunicationComplaintsPagination } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsPagination';
import { ManagerCommunicationComplaintsTableRow } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsTableRow';
import type {
  ManagerCommunicationComplaintsComplaint,
  ManagerCommunicationComplaintsComplaintStatus,
} from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';

export type ComplaintSortField = 'title' | 'student' | 'description' | 'status' | 'date' | 'resolvedBy';

interface ManagerCommunicationComplaintsTableProps {
  paginated: ManagerCommunicationComplaintsComplaint[];
  totalRows: number;
  startItem: number;
  endItem: number;
  effectivePage: number;
  pageCount: number;
  pageSize: number;
  setPageSize: (size: number) => void;
  setPage: (updater: number | ((prev: number) => number)) => void;
  expandedDesc: string[];
  toggleDesc: (id: string) => void;
  statusBadge: (status: ManagerCommunicationComplaintsComplaintStatus) => React.ReactNode;
  formatDate: (val: string) => string;
  onViewItem: (complaint: ManagerCommunicationComplaintsComplaint) => void;
  sortField: ComplaintSortField | null;
  sortDirection: 'asc' | 'desc';
  toggleSort: (field: ComplaintSortField) => void;
  onStatusChange?: (id: string, newStatus: ManagerCommunicationComplaintsComplaintStatus) => void;
  onResolveClick?: (complaint: ManagerCommunicationComplaintsComplaint) => void;
}

export function ManagerCommunicationComplaintsTable({
  paginated,
  totalRows,
  startItem,
  endItem,
  effectivePage,
  pageCount,
  pageSize,
  setPageSize,
  setPage,
  expandedDesc,
  toggleDesc,
  statusBadge,
  formatDate,
  onViewItem,
  sortField,
  sortDirection,
  toggleSort,
  onStatusChange,
  onResolveClick,
}: ManagerCommunicationComplaintsTableProps) {
  const tManagerUi = useTranslations('manager.manager_complaints.ui');

  const renderSortableHeader = (field: ComplaintSortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className="px-3 py-3"
      >
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className="group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1"
          aria-label={`${label}, sort ${
            isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'
          }`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDown size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown
              size={14}
              className="text-text-secondary group-hover:text-text-secondary motion-safe:transition-colors shrink-0"
              aria-hidden="true"
            />
          )}
        </button>
      </th>
    );
  };

  return (
    <div className="w-full mc-scroll-x overflow-x-auto">
      <table className="mc-table w-full">
        <caption className="sr-only">{tManagerUi('complaints')}</caption>
        <thead className="whitespace-nowrap">
          <tr className="border-b border-border bg-surface-highlight text-xs uppercase text-text-secondary font-semibold">
            <th scope="col" className="px-3 py-3">
              #
            </th>
            {renderSortableHeader('title', tManagerUi('title'))}
            {renderSortableHeader('student', tManagerUi('student'))}
            {renderSortableHeader('description', tManagerUi('description'))}
            {renderSortableHeader('status', tManagerUi('status'))}
            {renderSortableHeader('date', tManagerUi('date'))}
            {renderSortableHeader('resolvedBy', tManagerUi('resolved_by'))}
            <th scope="col" className="px-3 py-3">
              {tManagerUi('resolved_date')}
            </th>
            <th scope="col" className="px-3 py-3">
              {tManagerUi('actions')}
            </th>
          </tr>
        </thead>
        <tbody>
          {paginated.map((complaint, index) => (
            <ManagerCommunicationComplaintsTableRow
              key={complaint.id}
              complaint={complaint}
              rowNumber={effectivePage * pageSize + index + 1}
              expanded={expandedDesc.includes(complaint.id)}
              toggleDesc={toggleDesc}
              statusBadge={statusBadge}
              formatDate={formatDate}
              onViewItem={onViewItem}
              onStatusChange={onStatusChange}
              onResolveClick={onResolveClick}
            />
          ))}
        </tbody>
      </table>

      <ManagerCommunicationComplaintsPagination
        totalRows={totalRows}
        startItem={startItem}
        endItem={endItem}
        pageSize={pageSize}
        setPageSize={setPageSize}
        effectivePage={effectivePage}
        pageCount={pageCount}
        setPage={setPage}
      />
     </div>
  );
}
