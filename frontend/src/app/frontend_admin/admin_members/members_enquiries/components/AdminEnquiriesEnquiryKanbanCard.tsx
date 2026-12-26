'use client';
// RESPONSIBILITY: AdminEnquiriesEnquiryKanbanCard component owned by admin_enquiries.

import type { AdminEnquiriesEnquiryKanbanCardProps } from '@/app/frontend_admin/admin_members/members_enquiries/types/AdminMembersEnquiriesComponentTypes';
import { maskPhone } from '@/app/frontend_admin/admin_members/members_enquiries/utils/AdminMembersEnquiriesTextUtils';
import { CalendarDays,CheckCircle,Clock,Phone,User } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function AdminEnquiriesEnquiryKanbanCard({ enq, colClass, onClick }: AdminEnquiriesEnquiryKanbanCardProps) {
  const t = useTranslations('ADMIN_ENQUIRIES');
  const handledBy = typeof enq.handledBy === 'string' ? enq.handledBy.split(' ')[0] || t('UNASSIGNED') : t('UNASSIGNED');
  return (
    <button
      type="button"
      data-testid="admin_enquiries-AdminEnquiriesEnquiryKanbanCard-control-001"
      className={`w-full text-start rounded-lg border border-border bg-card p-3 shadow-card cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${colClass}`}
      onClick={onClick}
    >
      <div className="flex min-w-0 flex-col items-start gap-1">
        <p className="w-full truncate text-sm font-semibold text-text-primary">{enq.name}</p>
        <p className="inline-flex items-center gap-1 text-caption text-text-secondary"><Phone size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />{maskPhone(enq.phone)}</p>
      </div>
      <div data-testid="admin_enquiries-AdminEnquiriesEnquiryKanbanCard-state-002" className="mt-3 flex flex-wrap gap-1.5">
        <span data-testid="admin_enquiries-AdminEnquiriesEnquiryKanbanCard-state-003" className="inline-flex min-h-6 items-center rounded-full px-2 py-1 text-caption font-semibold bg-info-bg text-info-text">{enq.shift}</span>
        {enq.isOverdue ? (
          <span data-testid="admin_enquiries-AdminMembersEnquiriesEnquiryFollowUpBadge-state-001" className="inline-flex min-h-6 items-center gap-1 rounded-full px-2 py-1 text-caption font-semibold bg-danger-bg text-danger-text"><Clock size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />{t('FOLLOWUP_OVERDUE')}</span>
        ) : enq.isToday ? (
          <span data-testid="admin_enquiries-AdminMembersEnquiriesEnquiryFollowUpBadge-state-002" className="inline-flex min-h-6 items-center gap-1 rounded-full px-2 py-1 text-caption font-semibold bg-warning-bg text-warning-text"><Clock size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />{t('FOLLOWUP_TODAY')}</span>
        ) : enq.isUpcoming ? (
          <span data-testid="admin_enquiries-AdminMembersEnquiriesEnquiryFollowUpBadge-state-003" className="inline-flex min-h-6 items-center gap-1 rounded-full px-2 py-1 text-caption font-semibold bg-success-bg text-success-text"><Clock size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />{t('FOLLOWUP_UPCOMING')}</span>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <span className="inline-flex items-center gap-1 text-caption text-text-secondary"><CalendarDays size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />{enq.addedDate}</span>
        {enq.convertedDate && <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption font-semibold bg-success-bg text-success-text"><CheckCircle size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />{enq.convertedDate}</span>}
        <span className="inline-flex items-center gap-1 text-caption text-text-secondary"><User size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />{handledBy}</span>
      </div>
    </button>
  );
}

export { AdminEnquiriesEnquiryKanbanCard };

