'use client';

import { AlertCircle, Calendar, Layers, Megaphone, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { formatManagerHelpSupportCalendarDate } from '@/app/frontend_manager/manager_settings/settings_help_support/utils/ManagerSettingsHelpSupportDateFormatting';

interface AnnouncementItem {
  id: string;
  tagKey: string;
  colorClass: string;
  date: string;
  titleKey: string;
  descriptionKey: string;
}

interface ManagerSettingsHelpSupportAnnouncementsProps {
  announcements: AnnouncementItem[];
  locale: string;
  page?: number;
  totalPages?: number;
  totalCount?: number;
  onPageChange?: (nextPage: number) => void;
}

/** Displays live platform announcements without fragile translation-key guessing or mock ID checks. */
export function ManagerSettingsHelpSupportAnnouncements({
  announcements,
  locale,
  page = 1,
  totalPages = 1,
  totalCount,
  onPageChange,
}: ManagerSettingsHelpSupportAnnouncementsProps) {
  const tManagerUi = useTranslations('manager.manager_help_support.ui');

  const getAnnouncementBadgeInfo = (tagRaw: string) => {
    const tag = tagRaw.trim().toLowerCase();
    if (tag.includes('urgent') || tag.includes('high') || tag.includes('maintenance')) {
      return {
        icon: <Wrench size={12} className="shrink-0 text-warning-text" />,
        badgeClass: 'bg-warning-bg text-warning-text border-warning',
        cardBorder: 'border-l-4 border-l-warning',
      };
    }
    if (tag.includes('feature') || tag.includes('release')) {
      return {
        icon: <Megaphone size={12} className="shrink-0 text-success-text" />,
        badgeClass: 'bg-success-bg text-success-text border-success',
        cardBorder: 'border-l-4 border-l-success',
      };
    }
    return {
      icon: <Layers size={12} className="shrink-0 text-info-text" />,
      badgeClass: 'bg-info-bg text-info-text border-info',
      cardBorder: 'border-l-4 border-l-info',
    };
  };

  return (
    <div data-testid="manager_settings_help_support-announcements" className="max-w-4xl space-y-6 motion-safe:transition-all motion-safe:duration-200">
      {announcements.length === 0 && (
        <div
          className="flex items-start sm:items-center gap-3 p-3.5 rounded-xl bg-surface-highlight border border-border text-xs text-text-secondary"
          role="status"
        >
          <AlertCircle size={16} className="shrink-0 mt-0.5 sm:mt-0 text-text-secondary" />
          <p className="leading-relaxed">{tManagerUi('no_announcements')}</p>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary-subtle border border-border flex items-center justify-center text-text-primary">
            <Megaphone size={16} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-text-primary">{tManagerUi('announcements_heading')}</h2>
            <p className="text-xs text-text-secondary">{tManagerUi('announcements_sample_content_notice')}</p>
          </div>
        </div>
        <span className="mgr-badge mgr-badge--info text-xs font-mono self-start sm:self-auto">
          {totalCount ?? announcements.length}
        </span>
      </div>

      <div className="space-y-4">
        {announcements.map((ann, idx) => {
          const styleInfo = getAnnouncementBadgeInfo(ann.tagKey);
          return (
            <div
              key={ann.id}
              className={`mgr-card p-5 md:p-6 ${styleInfo.cardBorder} hover:border-border-focus motion-safe:transition-all motion-safe:duration-200 relative overflow-hidden group`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-md border ${styleInfo.badgeClass}`}>
                    {styleInfo.icon}
                    <span>{ann.tagKey || tManagerUi('announcement_default_tag')}</span>
                  </span>
                  {page === 1 && idx === 0 && (
                    <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary-subtle text-text-primary border border-border">
                      {tManagerUi('latest_badge')}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-text-secondary font-mono">
                  <Calendar size={13} className="text-text-secondary" />
                  <span>{formatManagerHelpSupportCalendarDate(ann.date, locale)}</span>
                </div>
              </div>
              <h3 className="text-base md:text-lg font-bold text-text-primary mb-2">{ann.titleKey || '—'}</h3>
              <p className="text-sm text-text-secondary leading-relaxed font-normal">{ann.descriptionKey || '—'}</p>
            </div>
          );
        })}
      </div>

      {onPageChange && totalPages > 1 && (
        <div
          data-testid="manager_settings_help_support-announcements-pagination"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs text-text-secondary"
        >
          <span>{tManagerUi('announcements_page_info', { page, totalPages, total: totalCount ?? announcements.length })}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="manager_settings_help_support-announcements-prev"
              disabled={page <= 1}
              onClick={() => onPageChange(Math.max(1, page - 1))}
              className="min-h-11 rounded-lg border border-border bg-surface px-3 font-semibold text-text-primary disabled:opacity-50 cursor-pointer"
            >
              {tManagerUi('previous_batch')}
            </button>
            <button
              type="button"
              data-testid="manager_settings_help_support-announcements-next"
              disabled={page >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              className="min-h-11 rounded-lg border border-border bg-surface px-3 font-semibold text-text-primary disabled:opacity-50 cursor-pointer"
            >
              {tManagerUi('next_batch')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
