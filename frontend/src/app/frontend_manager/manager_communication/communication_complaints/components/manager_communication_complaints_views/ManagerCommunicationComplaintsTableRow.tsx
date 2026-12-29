'use client';
// RESPONSIBILITY: Render one localized complaint desktop table row with masked phone and safe WhatsApp dispatch.

import { fetchManagerComplaintContact } from '@/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.api';
import { MANAGER_COMMUNICATION_COMPLAINTS_LIMITS } from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import type {
  ManagerCommunicationComplaintsComplaint,
  ManagerCommunicationComplaintsComplaintStatus,
} from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import {
  buildSafeComplaintWhatsAppUrl,
  maskComplaintPhone,
} from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsHelpers';
import { displayValue } from '@/lib/display_value';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { Armchair, ArrowUpRight, CheckCircle, Eye, MessageSquare, RefreshCw, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type React from 'react';
import { toast } from '@/lib/toast';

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
  onEscalateHq?: (complaint: ManagerCommunicationComplaintsComplaint) => void;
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
  onEscalateHq,
}: ManagerCommunicationComplaintsTableRowProps) {
  const tUi = useTranslations('manager.manager_complaints.ui');
  const long = complaint.description.length > MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.DESCRIPTION_PREVIEW_LEN;
  const locationTag = complaint.seatTag || tUi('general_area');
  const maskedPhone = maskComplaintPhone(complaint.phone);

  const handleWhatsApp = async (e: React.MouseEvent) => {
    e.stopPropagation();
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
    recordManualWhatsappDispatch({
      recipientPhone: rawPhone ?? '',
      messageContent: text,
      messageType: 'complaint',
      status: 'SENT',
    });
  };

  return (
    <tr className="border-b border-border last:border-0 hover:bg-surface-hover min-h-12">
      <td className="font-mono text-xs text-text-secondary px-3 py-3 align-middle">{rowNumber}</td>
      <td className="font-semibold px-3 py-3 align-middle">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span>{displayValue(complaint.title)}</span>
            {complaint.priority === 'Urgent' && (
              <span className="text-xs font-bold px-1.5 py-0.5 rounded-sm bg-danger-bg text-danger-text border border-danger">
                {tUi('priority_urgent_badge')}
              </span>
            )}
            {complaint.isEscalatedToHq && (
              <span className="text-xs font-bold px-1.5 py-0.5 rounded-sm bg-info-bg text-info-text border border-info">
                {tUi('escalated_hq_badge')}
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-warning-bg text-warning-text border border-warning font-mono text-xs font-bold">
            <Armchair size={11} aria-hidden="true" />
            <span>{locationTag}</span>
          </span>
        </div>
      </td>
      <td className="px-3 py-3 align-middle">
        <div className="space-y-0.5">
          <span className="font-semibold block text-text-primary">{complaint.student || tUi('anonymous')}</span>
          {maskedPhone && (
            <span className="text-xs text-text-secondary font-mono block">{maskedPhone}</span>
          )}
        </div>
      </td>
      <td className="px-3 py-3 align-middle leading-relaxed break-words max-w-xs">
        <span>
          {long && !expanded
            ? `${complaint.description.slice(0, MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.DESCRIPTION_PREVIEW_LEN)}…`
            : complaint.description}
        </span>
        {long && (
          <button type="button" onClick={() => toggleDesc(complaint.id)} className="bg-transparent border-0 text-primary-text text-xs underline ml-1 cursor-pointer">
            {expanded ? tUi('less') : tUi('more')}
          </button>
        )}
      </td>
      <td className="px-3 py-3 align-middle">{statusBadge(complaint.status)}</td>
      <td className="text-text-secondary px-3 py-3 align-middle">{formatDate(complaint.date)}</td>
      <td className="text-text-secondary px-3 py-3 align-middle">{displayValue(complaint.resolvedBy)}</td>
      <td className="text-text-secondary px-3 py-3 align-middle">
        {complaint.resolvedDate ? formatDate(complaint.resolvedDate) : '—'}
      </td>
      <td className="px-3 py-3 align-middle">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onViewItem(complaint)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
            title={tUi('view')}
            aria-label={tUi('view_complaint')}
          >
            <Eye size={14} aria-hidden="true" />
          </button>

          {complaint.status === 'Open' && (
            <button
              type="button"
              onClick={onStatusChange ? () => onStatusChange(complaint.id, 'In-Progress') : undefined}
              disabled={!onStatusChange}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-warning bg-warning-bg text-warning-text cursor-pointer disabled:opacity-50"
              title={tUi('action_mark_in_progress')}
              aria-label={tUi('aria_mark_in_progress', { id: complaint.id.slice(0, 8).toUpperCase() })}
            >
              <RefreshCw size={14} aria-hidden="true" />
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
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-success bg-success-bg text-success-text cursor-pointer"
              title={tUi('action_resolve_whatsapp')}
              aria-label={tUi('aria_mark_resolved', { id: complaint.id.slice(0, 8).toUpperCase() })}
            >
              <CheckCircle size={14} aria-hidden="true" />
            </button>
          )}

          {complaint.status !== 'Resolved' && !complaint.isEscalatedToHq && onEscalateHq && (
            <button
              type="button"
              onClick={() => onEscalateHq(complaint)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-info bg-info-bg text-info-text cursor-pointer"
              title={tUi('action_escalate_hq')}
              aria-label={tUi('aria_escalate_hq', { id: complaint.id.slice(0, 8).toUpperCase() })}
            >
              <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          )}

          {complaint.status === 'Resolved' && !complaint.isEscalatedToHq && onStatusChange && (
            <button
              type="button"
              onClick={() => onStatusChange(complaint.id, 'Open')}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-warning bg-warning-bg text-warning-text cursor-pointer"
              title={tUi('action_reopen')}
              aria-label={tUi('aria_reopen', { id: complaint.id.slice(0, 8).toUpperCase() })}
            >
              <RotateCcw size={14} aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={(e) => void handleWhatsApp(e)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-success bg-success-bg text-success-text cursor-pointer"
            title={tUi('action_whatsapp_student')}
            aria-label={tUi('action_whatsapp_student')}
          >
            <MessageSquare size={14} aria-hidden="true" />
          </button>
        </div>
      </td>
    </tr>
  );
}
