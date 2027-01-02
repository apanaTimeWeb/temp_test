'use client';

import type { ManagerMembersEnquiriesEnquiry,ManagerMembersEnquiriesEnquiryStatus } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';
import { formatManagerEnquiriesDisplayDate,maskManagerEnquiriesPhone } from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesUtilities';
import { Calendar, CheckCircle, CheckCircle2, Clock, Eye, Flame, MapPin, MessageCircle, Moon, Sun, Sunset, User, UserPlus, XCircle} from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';

export interface ManagerMembersEnquiriesMobileCardsProps {
  paginated: ManagerMembersEnquiriesEnquiry[];
  effectivePage: number;
  pageSize: number;
  selectedIds: string[];
  onToggleSelectOne?: (id: string) => void;
  onOpenDetails: (id: string) => void;
  onQuickConvert: (e: MouseEvent, enq?: ManagerMembersEnquiriesEnquiry) => void;
  onSendWhatsApp: (e: MouseEvent, enq: ManagerMembersEnquiriesEnquiry) => void;
  onMarkLost?: (enq: ManagerMembersEnquiriesEnquiry) => void;
  shiftLabels: Record<string, string>;
  statusLabels: Record<string, string>;
  locale: string;
}

export function ManagerMembersEnquiriesMobileCards({
  paginated,
  effectivePage,
  pageSize,
  selectedIds,
  onToggleSelectOne,
  onOpenDetails,
  onQuickConvert,
  onSendWhatsApp,
  onMarkLost,
  shiftLabels,
  statusLabels,
  locale,
}: ManagerMembersEnquiriesMobileCardsProps) {
  const tManagerUi = useTranslations('manager.manager_enquiries.ui');

  const renderShiftBadge = (shift: string) => {
    const label = shiftLabels[shift] ?? shift;
    switch (shift) {
      case 'Morning':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning">
            <Sun size={10} className="text-warning-text" />
            {label}
          </span>
        );
      case 'Afternoon':
      case 'Evening':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-primary">
            <Sunset size={10} className="text-primary-text" />
            {label}
          </span>
        );
      case 'Night':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-primary">
            <Moon size={10} className="text-primary-text" />
            {label}
          </span>
        );
      case 'Full Day':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-info-bg text-info border border-info">
            <Clock size={10} className="text-info" />
            {label}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-surface text-text-secondary border border-border">
            {label}
          </span>
        );
    }
  };

  const renderStatusBadge = (status: ManagerMembersEnquiriesEnquiryStatus, lostReason?: string) => {
    const label = statusLabels[status];
    switch (status) {
      case 'New':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-info-bg text-info border border-info">
            <UserPlus size={10} className="text-info" />
            {label}
          </span>
        );
      case 'Visited':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-warning-bg text-warning-text border border-warning">
            <MapPin size={10} className="text-warning-text" />
            {label}
          </span>
        );
      case 'Interested':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-primary-subtle text-primary-text border border-primary">
            <Flame size={10} className="text-primary-text" />
            {label}
          </span>
        );
      case 'Converted':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success-text border border-success">
            <CheckCircle2 size={10} className="text-success-text" />
            {label}
          </span>
        );
      case 'Lost':
        return (
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-danger-bg text-danger-text border border-danger"
            title={lostReason ? `Lost Reason: ${lostReason}` : undefined}
          >
            <XCircle size={10} className="text-danger-text" />
            {label}
            {lostReason && (
              <span className="text-xs font-normal text-danger-text ml-1">
                ({lostReason.split('/')[0].trim()})
              </span>
            )}
          </span>
        );
    }
  };

  return (
    <div className="crm-mobile-enquiry-list flex flex-col gap-3 p-3">
      {paginated.map((enq, idx) => {
        const isConvertDisabled = enq.status === 'Converted' || enq.status === 'Lost';
        const isSelected = selectedIds.includes(enq.id);
        return (
          <article className="crm-mobile-enquiry-card menq-surface-card border rounded-2xl p-4 shadow-md motion-safe:transition-all hover:border-primary" key={`mobile-${enq.id}`}>
            <div className="flex items-center gap-2.5 pb-2">
              {onToggleSelectOne && (
                <input
                  id={`mgr-enq-mobile-select-${enq.id}`}
                  name={`selectEnquiryMobile_${enq.id}`}
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelectOne(enq.id)}
                  aria-label={`Select enquiry ${enq.name}`}
                  className="h-4 w-4 shrink-0 rounded border-border accent-primary cursor-pointer"
                />
              )}
              <button type="button" className="crm-mobile-enquiry-main flex-1 text-left cursor-pointer" onClick={() => onOpenDetails(enq.id)}>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-primary-text bg-primary-subtle border border-primary px-2 py-0.5 rounded-md">
                      Sr. {effectivePage * pageSize + idx + 1}
                    </span>
                    <span className="font-bold text-text-primary text-sm">{enq.name}</span>
                  </div>
                  <span className="text-xs font-mono text-warning-text bg-warning-bg px-2 py-0.5 rounded-md border border-warning">
                    {maskManagerEnquiriesPhone(enq.phone)}
                  </span>
                </div>
              </button>
            </div>

            <div className="crm-mobile-enquiry-meta text-xs text-text-secondary grid grid-cols-2 gap-2.5 py-2.5 border-t border-b border-border my-2">
              <div>
                <span className="text-text-secondary text-xs uppercase font-semibold block mb-1">{tManagerUi('shift')}</span>
                {renderShiftBadge(enq.shift)}
              </div>
              <div>
                <span className="text-text-secondary text-xs uppercase font-semibold block mb-1">{tManagerUi('status')}</span>
                {renderStatusBadge(enq.status, enq.lostReason)}
              </div>
              <div>
                <span className="text-text-secondary text-xs uppercase font-semibold block mb-1">{tManagerUi('handled_by')}</span>
                <span className="inline-flex items-center gap-1 text-text-primary">
                  <User size={12} className="text-primary-text" />
                  {enq.handledBy === 'Unassigned' ? tManagerUi('unassigned') : enq.handledBy}
                </span>
              </div>
              <div>
                <span className="text-text-secondary text-xs uppercase font-semibold block mb-1">{tManagerUi('date_added')}</span>
                <span className="inline-flex items-center gap-1 text-text-primary">
                  <Calendar size={12} className="text-text-secondary" />
                  {formatManagerEnquiriesDisplayDate(enq.addedDate, locale, { today: tManagerUi('today'), yesterday: tManagerUi('yesterday') })}
                </span>
              </div>
            </div>

            <div className="crm-mobile-enquiry-actions flex items-center justify-end gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
              {/* WhatsApp Button */}
              <button
                type="button"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-success-bg text-success-text border border-success hover:opacity-90 motion-safe:transition-all cursor-pointer shadow-sm"
                aria-label={`WhatsApp: ${enq.name}`}
                title="Send WhatsApp"
                onClick={(e) => onSendWhatsApp(e, enq)}
              >
                <MessageCircle size={15} />
              </button>

              

              {/* View Button */}
              <button
                type="button"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-info-bg text-info border border-info hover:opacity-90 motion-safe:transition-all cursor-pointer shadow-sm"
                aria-label={tManagerUi('view_details')}
                title={tManagerUi('view_details')}
                onClick={() => onOpenDetails(enq.id)}
              >
                <Eye size={14} />
              </button>

              {/* Convert Button */}
              <button
                type="button"
                disabled={isConvertDisabled}
                className={`inline-flex items-center justify-center w-8 h-8 rounded-lg bg-primary-subtle text-primary-text border border-primary motion-safe:transition-all shadow-sm ${
                  isConvertDisabled ? 'opacity-40 cursor-not-allowed' : 'hover:opacity-90 cursor-pointer'
                }`}
                aria-label={enq.status === 'Converted' ? tManagerUi('already_converted') : enq.status === 'Lost' ? tManagerUi('already_marked_lost') : tManagerUi('convert_to_admission')}
                title={enq.status === 'Converted' ? tManagerUi('already_converted') : enq.status === 'Lost' ? tManagerUi('already_marked_lost') : tManagerUi('convert_to_admission')}
                onClick={(e) => onQuickConvert(e, enq)}
              >
                <CheckCircle size={14} />
              </button>

              {/* Close / Mark Lost Button */}
              <button
                type="button"
                className={`inline-flex items-center justify-center min-h-11 min-w-11 rounded-lg bg-danger-bg text-danger-text border border-danger motion-safe:transition-all shadow-sm ${
                  enq.status === 'Lost'
                    ? 'opacity-40 cursor-not-allowed'
                    : 'hover:opacity-90 cursor-pointer opacity-90 hover:opacity-100'
                }`}
                aria-label={enq.status === 'Lost' ? tManagerUi('already_marked_lost') : 'Mark Enquiry as Lost'}
                title={enq.status === 'Lost' ? tManagerUi('already_marked_lost') : 'Mark Enquiry as Lost'}
                disabled={enq.status === 'Lost'}
                onClick={(e) => {
                  e.stopPropagation();
                  onMarkLost?.(enq);
                }}
              >
                <XCircle size={14} />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
