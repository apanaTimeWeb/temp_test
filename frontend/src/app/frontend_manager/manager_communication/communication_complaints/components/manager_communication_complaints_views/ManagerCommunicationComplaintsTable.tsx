'use client';
// RESPONSIBILITY: Render responsive complaints list (mobile card stack + sticky desktop table) and pagination.

import { ManagerCommunicationComplaintsPagination } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsPagination';
import { fetchManagerComplaintContact } from '@/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.api';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { ManagerCommunicationComplaintsTableRow } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsTableRow';
import type {
  ManagerCommunicationComplaintsComplaint,
  ManagerCommunicationComplaintsComplaintStatus,
} from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import {
  buildSafeComplaintWhatsAppUrl,
  maskComplaintPhone,
} from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsHelpers';
import { displayValue } from '@/lib/display_value';
import { ArrowDown, ArrowUp, ArrowUpDown, ArrowUpRight, CheckCircle, Eye, MessageSquare, RefreshCw, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type React from 'react';
import { toast } from '@/lib/toast';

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
  onEscalateHq?: (complaint: ManagerCommunicationComplaintsComplaint) => void;
}

export function ManagerCommunicationComplaintsTable({
  paginated, totalRows, startItem, endItem, effectivePage, pageCount, pageSize,
  setPageSize, setPage, expandedDesc, toggleDesc, statusBadge, formatDate,
  onViewItem, sortField, sortDirection, toggleSort, onStatusChange, onResolveClick, onEscalateHq,
}: ManagerCommunicationComplaintsTableProps) {
  const tUi = useTranslations('manager.manager_complaints.ui');

  const renderSortableHeader = (field: ComplaintSortField, label: string) => {
    const isActive = sortField === field;
    const nextDir = isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending';
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="px-3 py-3">
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded px-1 -mx-1 cursor-pointer"
          aria-label={tUi('sort_aria', { label, direction: nextDir })}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? <ArrowUp size={14} aria-hidden="true" /> : <ArrowDown size={14} aria-hidden="true" />
          ) : (
            <ArrowUpDown size={14} aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <div className="w-full">
      <div className="md:hidden divide-y divide-border">
        {paginated.map((complaint) => {
          const locationTag = complaint.seatTag || tUi('general_area');
          const maskedPhone = maskComplaintPhone(complaint.phone);
          return (
            <article key={complaint.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-text-primary">{displayValue(complaint.title)}</p>
                  <p className="text-xs text-text-secondary font-mono">{locationTag} · {formatDate(complaint.date)}</p>
                </div>
                {statusBadge(complaint.status)}
              </div>
              <p className="text-xs text-text-primary leading-relaxed">{complaint.description}</p>
              <div className="flex items-center justify-between text-xs text-text-secondary">
                <span>{complaint.student || tUi('anonymous')}</span>
                {maskedPhone && <span className="font-mono">{maskedPhone}</span>}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onViewItem(complaint)}
                  className="inline-flex min-h-11 items-center gap-1.5 px-3 rounded-lg border border-border bg-card text-xs font-semibold text-text-primary cursor-pointer"
                >
                  <Eye size={14} aria-hidden="true" /> {tUi('view')}
                </button>
                {complaint.status === 'Open' && onStatusChange && (
                  <button
                    type="button"
                    onClick={() => onStatusChange(complaint.id, 'In-Progress')}
                    className="inline-flex min-h-11 items-center gap-1.5 px-3 rounded-lg border border-warning bg-warning-bg text-xs font-semibold text-warning-text cursor-pointer"
                  >
                    <RefreshCw size={14} aria-hidden="true" /> {tUi('in_progress')}
                  </button>
                )}
                {complaint.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() => (onResolveClick ? onResolveClick(complaint) : onStatusChange?.(complaint.id, 'Resolved'))}
                    className="inline-flex min-h-11 items-center gap-1.5 px-3 rounded-lg border border-success bg-success-bg text-xs font-semibold text-success-text cursor-pointer"
                  >
                    <CheckCircle size={14} aria-hidden="true" /> {tUi('resolve_ticket')}
                  </button>
                )}
                {complaint.status !== 'Resolved' && !complaint.isEscalatedToHq && onEscalateHq && (
                  <button
                    type="button"
                    onClick={() => onEscalateHq(complaint)}
                    className="inline-flex min-h-11 items-center gap-1.5 px-3 rounded-lg border border-info bg-info-bg text-xs font-semibold text-info-text cursor-pointer"
                    aria-label={tUi('aria_escalate_hq', { id: complaint.id.slice(0, 8).toUpperCase() })}
                  >
                    <ArrowUpRight size={14} aria-hidden="true" /> {tUi('action_escalate_hq')}
                  </button>
                )}
                {complaint.status === 'Resolved' && !complaint.isEscalatedToHq && onStatusChange && (
                  <button
                    type="button"
                    onClick={() => onStatusChange(complaint.id, 'Open')}
                    className="inline-flex min-h-11 items-center gap-1.5 px-3 rounded-lg border border-warning bg-warning-bg text-xs font-semibold text-warning-text cursor-pointer"
                    aria-label={tUi('aria_reopen', { id: complaint.id.slice(0, 8).toUpperCase() })}
                  >
                    <RotateCcw size={14} aria-hidden="true" /> {tUi('action_reopen')}
                  </button>
                )}
                <button
                  type="button"
                  aria-label={tUi('action_whatsapp_student')}
                  onClick={() => {
                    void (async () => {
                      const rawPhone = await fetchManagerComplaintContact(complaint.id);
                      const text = tUi('whatsapp_status_message', {
                        name: complaint.student || tUi('anonymous'),
                        id: complaint.id,
                        title: complaint.title,
                        location: locationTag,
                        status: complaint.status,
                        note: complaint.resolvedNote ? `\n${tUi('resolution')} ${complaint.resolvedNote}` : '',
                      });
                      const url = buildSafeComplaintWhatsAppUrl(rawPhone, text);
                      if (!url) {
                        toast.error(tUi('toast_no_phone'), { id: `complaints-no-phone-${complaint.id}` });
                        return;
                      }
                      const popup = window.open(url, '_blank', 'noopener,noreferrer');
                      if (popup) popup.opener = null;
                      if (rawPhone) {
                        recordManualWhatsappDispatch({
                          recipientPhone: rawPhone,
                          messageContent: text,
                          messageType: 'complaint',
                          status: 'SENT',
                        });
                      }
                    })();
                  }}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-success bg-success-bg text-success-text cursor-pointer"
                >
                  <MessageSquare size={14} aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="hidden md:block w-full overflow-x-auto max-h-[560px]">
        <table className="w-full border-collapse text-xs">
          <caption className="sr-only">{tUi('complaints')}</caption>
          <thead className="sticky top-0 z-10 whitespace-nowrap bg-surface-highlight">
            <tr className="border-b border-border text-xs uppercase text-text-secondary font-semibold">
              <th scope="col" className="px-3 py-3">#</th>
              {renderSortableHeader('title', tUi('title'))}
              {renderSortableHeader('student', tUi('student'))}
              {renderSortableHeader('description', tUi('description'))}
              {renderSortableHeader('status', tUi('status'))}
              {renderSortableHeader('date', tUi('date'))}
              {renderSortableHeader('resolvedBy', tUi('resolved_by'))}
              <th scope="col" className="px-3 py-3">{tUi('resolved_date')}</th>
              <th scope="col" className="px-3 py-3">{tUi('actions')}</th>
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
                onEscalateHq={onEscalateHq}
              />
            ))}
          </tbody>
        </table>
      </div>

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
