'use client';
import { useLocale,useTranslations } from 'next-intl';

import type { ManagerMembersEnquiriesKanbanCardProps } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesComponentTypes';
import { cleanManagerEnquiriesWhatsAppPhone,formatManagerEnquiriesDisplayDate,getManagerEnquiriesDemoPassWhatsAppUrl,maskManagerEnquiriesPhone } from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesUtilities';
import { toast } from '@/lib/toast';
import { CalendarDays,CheckCircle,Clock,MessageCircle,Moon,Sun,Sunset,User } from 'lucide-react';

export function ManagerMembersEnquiriesKanbanCard({ enq, colClass, onClick }: ManagerMembersEnquiriesKanbanCardProps) {
  const tManagerUi = useTranslations('manager.manager_enquiries.ui');
  const locale = useLocale();
  const shiftLabels: Record<string, string> = {
    Morning: tManagerUi('shift_morning'),
    Afternoon: tManagerUi('shift_afternoon'),
    Evening: tManagerUi('shift_evening'),
    Night: tManagerUi('shift_night'),
    'Full Day': tManagerUi('shift_full_day'),
    'Not specified': tManagerUi('not_specified'),
  };

  const handleWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = getManagerEnquiriesDemoPassWhatsAppUrl(enq);
    const phone = cleanManagerEnquiriesWhatsAppPhone(enq.phone);
    if (!url || !phone) {
      toast.error(`Valid phone number missing for ${enq.name}.`, { id: `enquiry-wa-invalid-${enq.id}` });
      return;
    }
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (win) win.opener = null;
  };

  const renderShiftIcon = (shift: string) => {
    switch (shift) {
      case 'Morning':
        return <Sun size={10} className="text-warning" />;
      case 'Afternoon':
      case 'Evening':
        return <Sunset size={10} className="text-warning" />;
      case 'Night':
        return <Moon size={10} className="text-primary-text" />;
      default:
        return <Clock size={10} className="text-info" />;
    }
  };

  const cleanDigits = enq.phone.replace(/\D/g, '');

  return (
    <div
      className={`crm-kanban-card menq-surface-card ${colClass} rounded-xl border p-3.5 shadow-sm hover:border-primary hover:shadow-md motion-safe:transition-all cursor-pointer`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <div className="crm-card-name-block flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <p className="crm-card-name font-bold text-sm text-text-primary truncate">{enq.name}</p>
          <span className="crm-card-phone inline-flex items-center gap-1.5 text-xs text-text-secondary font-mono mt-0.5">{maskManagerEnquiriesPhone(enq.phone)}</span>
        </div>
        <button
          type="button"
          onClick={handleWhatsApp}
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-success-bg text-success-text border border-success hover:opacity-90 motion-safe:transition-all shrink-0 cursor-pointer"
          title={`WhatsApp ${enq.name}`}
          aria-label={`WhatsApp ${enq.name}`}
        >
          <MessageCircle size={14} />
        </button>
      </div>

      <div className="crm-card-badges flex flex-wrap gap-1.5 mb-2.5">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-primary">
          {renderShiftIcon(enq.shift)}
          {shiftLabels[enq.shift] ?? enq.shift}
        </span>
        {enq.isOverdue ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-danger">
            <Clock size={10} className="text-danger-text" /> {tManagerUi('overdue')}
          </span>
        ) : enq.isToday ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning">
            <Clock size={10} className="text-warning-text" /> {tManagerUi('today')}
          </span>
        ) : enq.isUpcoming ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
            <Clock size={10} className="text-success-text" /> {tManagerUi('upcoming')}
          </span>
        ) : null}
        {enq.status === 'Lost' && enq.lostReason && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-danger truncate max-w-[180px]" title={enq.lostReason}>
            {enq.lostReason.split('/')[0].trim()}
          </span>
        )}
      </div>

      <div className="crm-card-footer flex items-center justify-between text-xs text-text-secondary pt-2 border-t border-border">
        <span className="crm-card-footer-item inline-flex items-center gap-1 text-text-secondary">
          <CalendarDays size={11} className="text-text-secondary" />
          {formatManagerEnquiriesDisplayDate(enq.addedDate, locale, { today: tManagerUi('today'), yesterday: tManagerUi('yesterday') })}
        </span>
        {enq.convertedDate && (
          <span className="crm-card-footer-converted inline-flex items-center gap-1 text-success-text font-semibold">
            <CheckCircle size={11} className="text-success-text" />
            {formatManagerEnquiriesDisplayDate(enq.convertedDate, locale, { today: tManagerUi('today'), yesterday: tManagerUi('yesterday') })}
          </span>
        )}
        <span className="crm-card-footer-item inline-flex items-center gap-1 text-primary-text">
          <User size={11} className="text-primary-text" />
          {enq.handledBy === 'Unassigned' ? tManagerUi('unassigned') : enq.handledBy.split(' ')[0]}
        </span>
      </div>
    </div>
  );
}
