'use client';
import AdminSettingsSecurityAuditTrailPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityAuditTrailPanel';
import AdminSecurityBlockedUsersPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityBlockedUsersPanel';
import AdminSecurityDeviceSessionsPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityDeviceSessionsPanel';
import AdminSettingsSecurityEventsPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityEventsPanel';
import AdminSecurityFailedLoginsPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityFailedLoginsPanel';
import AdminSettingsSecurityMfaPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityMfaPanel';
import AdminSettingsSecurityPolicyPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityPolicyPanel';
import { ADMIN_SECURITY_NAV_ITEMS } from '@/app/frontend_admin/admin_settings/settings_security/constants/admin_settings_security.constants';
import useAdminSecurityTabState from '@/app/frontend_admin/admin_settings/settings_security/hooks/useAdminSettingsSecurityTabState';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

// RESPONSIBILITY: Owns security-tab selection and delegates each security view to its live backend panel.
// DATA FLOW: route -> URL tab state -> module panels.

export default function AdminSecurityPage() {
  const t = useTranslations('ADMIN_SECURITY');
  const [activeTab, setActiveTab] = useAdminSecurityTabState();

  return (
    <AdminErrorBoundary
      title={t('ROUTE_ERROR_TITLE')}
      description={t('ROUTE_ERROR_DESCRIPTION')}
      retryLabel={t('RETRY')}
    >
      <div className="mx-auto w-full max-w-7xl space-y-4 p-4 sm:p-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('PAGE_TITLE')}</h1>
          <p className="mt-1 text-sm text-text-secondary">
            {t('PAGE_SUBTITLE')}
          </p>
        </header>

        <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
          <nav aria-label={t('NAV_LABEL')} className="admin-card flex gap-2 overflow-x-auto lg:flex-col">
            {ADMIN_SECURITY_NAV_ITEMS.map(({ id, labelKey, icon: Icon }) => (
              <button
                key={id}
                type="button"
                data-testid={`admin_security-AdminSecurityNavigation-tab-${id}`}
                aria-current={activeTab === id ? 'page' : undefined}
                aria-pressed={activeTab === id}
                onClick={() => setActiveTab(id)}
                className={`admin-tab-button min-h-11 shrink-0 ${activeTab === id ? 'admin-tab-button-active' : ''}`}
              >
                <Icon size={18} strokeWidth={2} className={activeTab === id ? 'text-primary-text' : 'text-text-secondary'} aria-hidden="true" />
                {t(labelKey)}
              </button>
            ))}
          </nav>

          <div className="min-w-0">
            {activeTab === 'login-security' && (
              <div className="space-y-4">
                <AdminSettingsSecurityPolicyPanel />
                <AdminSettingsSecurityMfaPanel />
              </div>
            )}
            {activeTab === 'active-sessions' && <AdminSecurityDeviceSessionsPanel />}
            {activeTab === 'failed-logins' && <AdminSecurityFailedLoginsPanel />}
            {activeTab === 'blocked-users' && <AdminSecurityBlockedUsersPanel />}
            {activeTab === 'events' && <AdminSettingsSecurityEventsPanel />}
            {activeTab === 'audit-trail' && <AdminSettingsSecurityAuditTrailPanel />}
          </div>
        </div>
      </div>
    </AdminErrorBoundary>
  );
}
