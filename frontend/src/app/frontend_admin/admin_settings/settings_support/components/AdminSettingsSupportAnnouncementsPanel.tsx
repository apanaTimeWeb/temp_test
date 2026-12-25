'use client';
// RESPONSIBILITY: Displays live platform operational bulletins published for library administrators.

import { useAdminSupportAnnouncementsData } from '@/app/frontend_admin/admin_settings/settings_support/hooks/useAdminSettingsSupportAnnouncements';
import { resolveAdminSettingsSupportErrorMessage } from '@/app/frontend_admin/admin_settings/settings_support/utils/resolveAdminSettingsSupportErrorMessage';
import { displayValue } from '@/lib/display_value';
import { format } from 'date-fns';
import { BellRing } from 'lucide-react';
import { useTranslations } from 'next-intl';

function formatBulletinDate(value: string): string {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? displayValue(value) : format(d, 'dd MMM yyyy');
}

export default function AdminSettingsSupportAnnouncementsPanel() {
  const t = useTranslations('ADMIN_SUPPORT');
  const { announcements, isLoading, isError, error, reload } = useAdminSupportAnnouncementsData();

  return (
    <section
      className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5"
      aria-labelledby="admin-support-announcements-title"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2
            id="admin-support-announcements-title"
            className="text-lg font-bold text-text-primary flex items-center gap-2"
          >
            <BellRing size={18} className="text-warning-text" aria-hidden="true" />
            <span>{t('ANNOUNCEMENTS_TITLE')}</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            {t('ANNOUNCEMENTS_SUBTITLE')}
          </p>
        </div>
        <span className="self-start sm:self-auto text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-surface-highlight border border-border text-text-secondary">
          {t('ACTIVE_BULLETINS_COUNT', { count: announcements.length })}
        </span>
      </div>

      {isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{resolveAdminSettingsSupportErrorMessage(error, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('LOAD_ANNOUNCEMENTS_ERROR') })}</span>
          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover"
          >
            {t('RETRY')}
          </button>
        </div>
      )}

      {isLoading && announcements.length === 0 ? (
        <div role="status" className="p-8 text-center text-sm text-text-secondary">
          {t('LOADING_ANNOUNCEMENTS')}
        </div>
      ) : announcements.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-secondary">
          {t('ANNOUNCEMENTS_EMPTY')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {announcements.map((announcement) => (
            <article
              key={announcement.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-surface-highlight p-4 motion-safe:transition-colors hover:border-border-focus hover:bg-surface-hover space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-primary-subtle border border-border-focus text-primary-text">
                    {formatBulletinDate(announcement.publishedAt)}
                  </span>
                  <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
                </div>
                <h3 className="font-bold text-sm text-text-primary">{announcement.title}</h3>
                <p className="text-xs text-text-secondary leading-relaxed">{displayValue(announcement.message)}</p>
                {announcement.validTill && (
                  <p className="text-xs text-text-secondary font-mono">
                    {t('VALID_TILL_LABEL', { date: formatBulletinDate(announcement.validTill) })}
                  </p>
                )}
              </div>
              <div className="pt-2.5 border-t border-border flex items-center justify-between text-xs text-text-secondary">
                <span>{announcement.category.toUpperCase() === 'MAINTENANCE' ? t('ANNOUNCEMENT_CAT_MAINTENANCE') : announcement.category.toUpperCase() === 'OPERATIONS' ? t('ANNOUNCEMENT_CAT_OPERATIONS') : announcement.category.toUpperCase() === 'GENERAL' ? t('ANNOUNCEMENT_CAT_GENERAL') : announcement.category}</span>
                <span className="text-success-text font-semibold">{announcement.priority.toUpperCase() === 'HIGH' ? t('PRIORITY_HIGH') : announcement.priority.toUpperCase() === 'MEDIUM' ? t('PRIORITY_MEDIUM') : announcement.priority.toUpperCase() === 'LOW' ? t('PRIORITY_LOW') : announcement.priority.toUpperCase() === 'CRITICAL' ? t('PRIORITY_CRITICAL') : announcement.priority}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
