'use client';

import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { Calendar, CheckCircle, Eye, MessageCircle, User, XCircle } from 'lucide-react';
import {
  formatManagerEnquiriesDisplayDate,
  maskManagerEnquiriesPhone,
} from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesUtilities';
import type { ManagerMembersEnquiriesEnquiry } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';

interface ManagerMembersEnquiriesDesktopRowProps {
  enq: ManagerMembersEnquiriesEnquiry;
  srNo: number;
  locale: string;
  tManagerUi: (key: string) => string;
  shiftBadge: ReactNode;
  statusBadge: ReactNode;
  isSelected?: boolean;
  onToggleSelectOne?: (id: string) => void;
  onOpenDetails: (id: string) => void;
  onKeyDown: (e: KeyboardEvent<HTMLTableRowElement>, id: string) => void;
  onSendWhatsApp: (e: MouseEvent, enq: ManagerMembersEnquiriesEnquiry) => void;
  onQuickConvert: (e: MouseEvent, enq: ManagerMembersEnquiriesEnquiry) => void;
  onMarkLost: (enq: ManagerMembersEnquiriesEnquiry) => void;
}

export function ManagerMembersEnquiriesDesktopRow({
  enq,
  srNo,
  locale,
  tManagerUi,
  shiftBadge,
  statusBadge,
  isSelected = false,
  onToggleSelectOne,
  onOpenDetails,
  onKeyDown,
  onSendWhatsApp,
  onQuickConvert,
  onMarkLost,
}: ManagerMembersEnquiriesDesktopRowProps) {
  const isConvertDisabled = enq.status === 'Converted' || enq.status === 'Lost';
  return (
    <tr
      onClick={() => onOpenDetails(enq.id)}
      onKeyDown={(e) => onKeyDown(e, enq.id)}
      tabIndex={0}
      role="link"
      aria-label={`${tManagerUi('view_details')}: ${enq.name}`}
      className="menq-table-body-row border-b last:border-0 h-14 cursor-pointer motion-safe:transition-colors text-text-primary"
    >
      {onToggleSelectOne && (
        <td className="p-3.5 w-10" onClick={(e) => e.stopPropagation()}>
          <input
            id={`mgr-enq-select-${enq.id}`}
            name={`selectEnquiry_${enq.id}`}
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelectOne(enq.id)}
            aria-label={`Select enquiry ${enq.name}`}
            className="h-4 w-4 rounded border-border accent-primary cursor-pointer"
          />
        </td>
      )}
      <td className="p-3.5 text-text-secondary font-semibold text-xs">{srNo}</td>
      <td className="p-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-primary-subtle border border-primary flex items-center justify-center text-xs font-bold text-primary-text shrink-0">
            {enq.avatar}
          </div>
          <span className="font-semibold text-text-primary">{enq.name}</span>
        </div>
      </td>
      <td className="p-3.5 font-mono text-sm text-text-secondary">{maskManagerEnquiriesPhone(enq.phone)}</td>
      <td className="p-3.5">{shiftBadge}</td>
      <td className="p-3.5">{statusBadge}</td>
      <td className="p-3.5 text-text-secondary text-xs">
        <div className="inline-flex items-center gap-1.5">
          <User size={13} className="text-primary-text" />
          <span>{enq.handledBy === 'Unassigned' ? tManagerUi('unassigned') : enq.handledBy}</span>
        </div>
      </td>
      <td className="p-3.5 text-text-secondary text-xs">
        <div className="inline-flex items-center gap-1.5">
          <Calendar size={13} className="text-text-secondary" />
          <span>
            {formatManagerEnquiriesDisplayDate(enq.addedDate, locale, {
              today: tManagerUi('today'),
              yesterday: tManagerUi('yesterday'),
            })}
          </span>
        </div>
      </td>
      <td className="p-3.5">
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-success-bg text-success-text border border-success hover:opacity-90 hover:scale-105 active:scale-95 shadow-sm motion-safe:transition-all cursor-pointer"
            aria-label={`WhatsApp ${enq.name}`}
            title={`WhatsApp chat with ${enq.name}`}
            onClick={(e) => onSendWhatsApp(e, enq)}
          >
            <MessageCircle size={15} />
          </button>
          <button
            type="button"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-info-bg text-info border border-info hover:opacity-90 hover:scale-105 active:scale-95 shadow-sm motion-safe:transition-all cursor-pointer"
            aria-label={tManagerUi('view_details')}
            title={tManagerUi('view_details')}
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetails(enq.id);
            }}
          >
            <Eye size={14} />
          </button>
          <button
            type="button"
            disabled={isConvertDisabled}
            className={`inline-flex items-center justify-center w-8 h-8 rounded-lg bg-primary-subtle text-primary-text border border-primary shadow-sm motion-safe:transition-all ${
              isConvertDisabled
                ? 'opacity-40 cursor-not-allowed'
                : 'hover:opacity-90 hover:scale-105 active:scale-95 cursor-pointer'
            }`}
            aria-label={enq.status === 'Converted' ? tManagerUi('already_converted') : enq.status === 'Lost' ? tManagerUi('already_marked_lost') : tManagerUi('convert_to_admission')}
            title={enq.status === 'Converted' ? tManagerUi('already_converted') : enq.status === 'Lost' ? tManagerUi('already_marked_lost') : tManagerUi('convert_to_admission')}
            onClick={(e) => onQuickConvert(e, enq)}
          >
            <CheckCircle size={14} />
          </button>
          <button
            type="button"
            className={`inline-flex items-center justify-center min-h-11 min-w-11 rounded-lg bg-danger-bg text-danger-text border border-danger motion-safe:transition-all shadow-sm ${
              enq.status === 'Lost'
                ? 'opacity-40 cursor-not-allowed'
                : 'hover:opacity-90 hover:scale-105 active:scale-95 cursor-pointer opacity-80 hover:opacity-100'
            }`}
            title={enq.status === 'Lost' ? tManagerUi('already_marked_lost') : 'Mark Enquiry as Lost'}
            aria-label={enq.status === 'Lost' ? tManagerUi('already_marked_lost') : 'Mark Enquiry as Lost'}
            disabled={enq.status === 'Lost'}
            onClick={(e) => {
              e.stopPropagation();
              onMarkLost(enq);
            }}
          >
            <XCircle size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
}
