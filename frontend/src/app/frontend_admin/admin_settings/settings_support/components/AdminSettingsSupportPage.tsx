'use client';

// Responsibility: AdminSupportPage presentation component owned by admin_support.

import AdminSettingsSupportAnnouncementsPanel from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportAnnouncementsPanel';
import AdminSupportTicketsPanel from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportTicketsPanel';
import { ADMIN_SUPPORT_NAVIGATION_ITEMS } from '@/app/frontend_admin/admin_settings/settings_support/constants/admin_settings_support.constants';
import useAdminSupportTabState from '@/app/frontend_admin/admin_settings/settings_support/hooks/useAdminSettingsSupportTabState';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { Headphones, LifeBuoy, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function AdminSupportPage() {
  const t = useTranslations('ADMIN_SUPPORT');
  const [activeTab, setActiveTab] = useAdminSupportTabState();

  return (
    <AdminErrorBoundary
      title={t('ROUTE_ERROR_TITLE')}
      description={t('ROUTE_ERROR_DESCRIPTION')}
      retryLabel={t('RETRY')}
    >
    <div className="min-w-0 space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-border-focus bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary-text">
            <Headphones size={13} className="text-primary-text" aria-hidden="true" />
            <span>{t('HEADER_BADGE')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary flex items-center gap-2.5">
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-primary-subtle border border-border-focus flex items-center justify-center text-primary-text shrink-0">
              <LifeBuoy size={18} aria-hidden="true" />
            </div>
            <span>{t('PAGE_TITLE')}</span>
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
            {t('PAGE_SUBTITLE')}
          </p>
        </div>

        <div className="hidden md:flex items-center gap-3 rounded-2xl border border-border bg-card p-3 text-xs">
          <div className="h-8 w-8 rounded-xl bg-success-bg border border-success flex items-center justify-center text-success-text">
            <ShieldCheck size={16} aria-hidden="true" />
          </div>
          <div>
            <span className="font-semibold text-text-primary block">{t('PRIORITY_SLA_TITLE')}</span>
            <span className="text-xs text-success-text font-mono">{t('PRIORITY_SLA_VALUE')}</span>
          </div>
        </div>
      </header>

      <nav
        className="flex items-center gap-2 border-b border-border pb-3 overflow-x-auto"
        aria-label={t('SUPPORT_SECTIONS_LABEL')}
      >
        {ADMIN_SUPPORT_NAVIGATION_ITEMS.map((item) => {
          const Icon = item.icon;
          const selected = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`admin_support-AdminSettingsSupportMain-navigation-${item.id}`}
              aria-current={selected ? 'page' : undefined}
              aria-pressed={selected}
              onClick={() => setActiveTab(item.id)}
              className={`flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold motion-safe:transition-colors cursor-pointer border ${
                selected
                  ? 'bg-primary text-on-primary shadow-card border-border-focus'
                  : 'bg-card border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              <Icon
                size={15}
                strokeWidth={2.2}
                className={selected ? 'text-on-primary' : 'text-text-secondary'}
                aria-hidden="true"
              />
              <span>{t(item.labelKey)}</span>
            </button>
          );
        })}
      </nav>

      <div className="min-w-0" aria-live="polite">
        {activeTab === 'tickets' && <AdminSupportTicketsPanel />}
        {activeTab === 'announcements' && <AdminSettingsSupportAnnouncementsPanel />}
      </div>
    </div>
    </AdminErrorBoundary>
  );
}
