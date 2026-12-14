'use client';

import type {
  ManagerCommunicationComplaintsComplaint,
  ManagerCommunicationComplaintsComplaintStatus,
} from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import { Armchair, CheckCircle, Eye, MessageSquare, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

interface ManagerCommunicationComplaintsTableRowProps {
  complaint: ManagerCommunicationComplaintsComplaint;
  rowNumber: number;
  expanded: boolean;
  toggleDesc: (id: string) => void;
  statusBadge: (status: ManagerCommunicationComplaintsComplaintStatus) => React.ReactNode;
  formatDate: (val: string) => string;
  onViewItem: (complaint: ManagerCommunicationComplaintsComplaint) => void;
  onStatusChange?: (id: string, newStatus: ManagerCommunicationComplaintsComplaintStatus) => void;
  onResolveClick?: (complaint: ManagerCommunicationComplaintsComplaint) => void;
}

export function ManagerCommunicationComplaintsTableRow({
  complaint,
  rowNumber,
  expanded,
  toggleDesc,
  statusBadge,
  formatDate,
  onViewItem,
  onStatusChange,
  onResolveClick,
}: ManagerCommunicationComplaintsTableRowProps) {
  const tManagerUi = useTranslations('manager.manager_complaints.ui');
  const long = complaint.description.length > 60;
  const locationTag = complaint.seatTag || 'General Area';

  return (
    <tr className="border-b border-border last:border-0 hover:bg-surface-hover even:bg-surface-zebra h-12">
      <td className="mc-td-mono px-3 py-3 align-middle">{rowNumber}</td>
      <td className="mc-td-bold px-3 py-3 align-middle">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span>{complaint.title}</span>
            {complaint.priority === 'Urgent' && (
              <span className="text-micro font-bold px-1.5 py-0.5 rounded-sm bg-danger-bg text-danger border border-danger">
                URGENT
              </span>
            )}
          </div>
          <div>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-warning-bg text-warning border border-warning font-mono text-micro font-bold">
              <Armchair size={10} className="text-warning shrink-0" />
              <span>{locationTag}</span>
            </span>
          </div>
        </div>
      </td>
      <td className="px-3 py-3 align-middle">
        <div className="space-y-0.5">
          <span className="font-semibold block text-text-primary">{complaint.student ?? 'Anonymous'}</span>
          {complaint.phone && (
            <span className="text-micro text-text-secondary font-mono block">+91 {complaint.phone}</span>
          )}
        </div>
      </td>
      <td className="px-3 py-3 align-middle">
        <span>
          {long && !expanded ? `${complaint.description.slice(0, 60)}…` : complaint.description}
        </span>
        {long && (
          <button
            type="button"
            onClick={() => toggleDesc(complaint.id)}
            className="mc-link-btn ml-1 cursor-pointer"
          >
            {expanded ? tManagerUi('less') : tManagerUi('more')}
          </button>
        )}
      </td>
      <td className="px-3 py-3 align-middle">{statusBadge(complaint.status)}</td>
      <td className="mc-td-muted px-3 py-3 align-middle">{formatDate(complaint.date)}</td>
      <td className="mc-td-muted px-3 py-3 align-middle">{complaint.resolvedBy ?? '—'}</td>
      <td className="mc-td-muted px-3 py-3 align-middle">
        {complaint.resolvedDate ? formatDate(complaint.resolvedDate) : '—'}
      </td>
      <td className="px-3 py-3 align-middle">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onViewItem(complaint)}
            className="p-1.5 rounded-lg border border-border bg-card text-text-secondary hover:text-text-primary hover:border-border-focus hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            title={tManagerUi('view')}
            aria-label={tManagerUi('view_complaint')}
          >
            <Eye size={13} />
          </button>

          {complaint.status === 'Open' && (
            <button
              type="button"
              onClick={onStatusChange ? () => onStatusChange(complaint.id, 'In-Progress') : undefined}
              disabled={!onStatusChange}
              className="p-1.5 rounded-lg border border-warning bg-warning-bg text-warning hover:bg-warning-bg motion-safe:transition-colors cursor-pointer"
              title="Mark as In-Progress"
              aria-label={`Mark #${complaint.id} in progress`}
            >
              <RefreshCw size={13} />
            </button>
          )}

          {complaint.status !== 'Resolved' && (
            <button
              type="button"
              onClick={
                onResolveClick
                  ? () => onResolveClick(complaint)
                  : onStatusChange
                    ? () => onStatusChange(complaint.id, 'Resolved')
                    : undefined
              }
              className="p-1.5 rounded-lg border border-success bg-success-bg text-success hover:bg-success-bg motion-safe:transition-colors cursor-pointer"
              title="Resolve & Send WhatsApp"
              aria-label={`Mark #${complaint.id} resolved`}
            >
              <CheckCircle size={13} />
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const studentName = complaint.student || 'Student';
              let cleanPhone = (complaint.phone || '9876543210').replace(/\D/g, '');
              if (cleanPhone.length === 11 && cleanPhone.startsWith('0')) cleanPhone = cleanPhone.slice(1);
              const targetPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
              const resolutionText = complaint.resolvedNote ? `\nResolution: ${complaint.resolvedNote}` : '';
              const text = encodeURIComponent(
                `Hello ${studentName},\nRegarding your query #${complaint.id} ("${complaint.title}") at [${locationTag}]:\nCurrent status is: ${complaint.status}.${resolutionText}\n— Central Library Team`
              );
              window.open(`https://wa.me/${targetPhone}?text=${text}`, '_blank', 'noopener,noreferrer');
            }}
            className="p-1.5 rounded-lg border border-success bg-success-bg text-success hover:bg-success-bg motion-safe:transition-colors cursor-pointer"
            title="Open WhatsApp chat with student"
            aria-label="WhatsApp student"
          >
            <MessageSquare size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}
