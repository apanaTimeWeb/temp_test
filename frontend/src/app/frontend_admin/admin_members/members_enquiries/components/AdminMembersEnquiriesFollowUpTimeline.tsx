'use client';

import type { FollowUp } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { formatAdminEnquiriesDate } from '@/app/frontend_admin/admin_members/members_enquiries/utils/AdminMembersEnquiriesTextUtils';
import { Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminMembersEnquiriesFollowUpTimelineProps {
  followUps: readonly FollowUp[];
  locale: string;
}

export function AdminMembersEnquiriesFollowUpTimeline({
  followUps,
  locale,
}: AdminMembersEnquiriesFollowUpTimelineProps) {
  const t = useTranslations('ADMIN_ENQUIRIES');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <h3 className="text-base font-bold text-text-primary flex items-center gap-2">
            <Clock size={16} className="text-primary-text" aria-hidden="true" />
            {tOr('TIMELINE_TITLE', 'Manager Follow-up Trail & Notes')}
          </h3>
          <p className="text-xs text-text-secondary mt-0.5">{tOr('TIMELINE_SUBTITLE', 'Chronological record of manager conversations & updates')}</p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full border border-border bg-surface-highlight text-text-secondary">
          {followUps.length === 1 ? tOr('TIMELINE_RECORD_ONE', `${followUps.length} Record`, { count: followUps.length }) : tOr('TIMELINE_RECORD_OTHER', `${followUps.length} Records`, { count: followUps.length })}
        </span>
      </div>

      <div className="mt-5">
        {followUps.length === 0 ? (
          <div data-testid="admin_enquiries-AdminEnquiriesEnquiryDetailPageView-state-003" className="flex flex-col items-center justify-center py-12 text-center">
            <Clock size={32} className="text-text-disabled mb-2" strokeWidth={1.5} aria-hidden="true" />
            <p data-testid="admin_enquiries-AdminEnquiriesEnquiryDetailPageView-state-004" className="text-sm font-medium text-text-secondary">
              {t('VIEW_NO_FOLLOWUPS')}
            </p>
            <p className="text-xs text-text-secondary mt-1">
              {tOr('TIMELINE_EMPTY_HINT', 'Branch manager has not recorded call logs yet for this enquiry lead.')}
            </p>
          </div>
        ) : (
          <div className="relative ps-6 space-y-4 before:absolute before:bottom-2 before:start-2 before:top-2 before:w-0.5 before:bg-border">
            {followUps.map((followUp) => (
              <div key={followUp.id} className="relative group">
                <div className="absolute -start-6 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-card bg-primary shadow-card" />
                <div className="rounded-xl border border-border bg-surface-highlight p-4 motion-safe:transition-colors hover:border-border-focus">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                    <span className="text-xs font-semibold text-text-primary">
                      {formatAdminEnquiriesDate(followUp.date, locale)}
                      {followUp.time && <span className="text-text-secondary font-normal ms-1.5">({followUp.time})</span>}
                    </span>
                    <span className="text-xs font-medium text-primary-text bg-primary-subtle px-2 py-0.5 rounded border border-border-focus">
                      {tOr('TIMELINE_LOGGED_BY', `Logged by: ${followUp.by}`, { by: followUp.by })}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs text-text-secondary leading-relaxed whitespace-pre-wrap">{followUp.remark}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
