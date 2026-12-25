'use client';

import AdminProfileEditForm from '@/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfileEditForm';
import AdminSettingsProfileLibraryForm from '@/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfileLibraryForm';
import AdminProfilePasswordForm from '@/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfilePasswordForm';
import AdminSettingsProfileReadOnlyPanels from '@/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfileReadOnlyPanels';
import AdminSettingsProfileUnsavedChangesDialog from '@/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfileUnsavedChangesDialog';
import { ADMIN_SETTINGS_PROFILE_ROUTES } from '@/app/frontend_admin/admin_settings/settings_profile/config/admin_settings_profile.url_config';
import { ADMIN_PROFILE_NAVIGATION_ITEMS } from '@/app/frontend_admin/admin_settings/settings_profile/constants/admin_settings_profile.constants';
import { useAdminSettingsProfileRecord } from '@/app/frontend_admin/admin_settings/settings_profile/hooks/useAdminSettingsProfileData';
import useAdminSettingsProfileUnsavedChangesGuard from '@/app/frontend_admin/admin_settings/settings_profile/hooks/useAdminSettingsProfileUnsavedChangesGuard';
import type { AdminProfileNavigationItem, AdminProfileTab } from '@/app/frontend_admin/admin_settings/settings_profile/types/AdminSettingsProfileTypes';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { ArrowRight, BellRing, Lock, ShieldAlert, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

export default function AdminSettingsProfileMain() {
  const t = useTranslations('ADMIN_PROFILE');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const [profileDraftDirty, setProfileDraftDirty] = useState(false);
  const [pendingNavigationHref, setPendingNavigationHref] = useState<string | null>(null);
  useAdminSettingsProfileRecord(true);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get('view');
  const forcePasswordReset = searchParams.get('forcePasswordReset') === '1';
  const [localActiveTab, setLocalActiveTab] = useState<AdminProfileTab | null>(null);
  useEffect(() => {
    setLocalActiveTab(null);
  }, [requestedTab]);
  const activeTab: AdminProfileTab = localActiveTab ?? (ADMIN_PROFILE_NAVIGATION_ITEMS.some((item) => item.id === requestedTab)
    ? requestedTab as AdminProfileTab
    : forcePasswordReset
      ? 'password'
      : 'profile');
  useEffect(() => {
    if (requestedTab === 'branches') {
      router.replace(ADMIN_SETTINGS_PROFILE_ROUTES.BRANCHES);
    }
  }, [requestedTab, router]);
  const setActiveTab = useCallback((tab: AdminProfileTab) => {
    setLocalActiveTab(tab);
    const next = new URLSearchParams(searchParams.toString());
    next.set('view', tab);
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);
  const handleBlockedNavigation = useCallback((href: string) => setPendingNavigationHref(href), []);
  useAdminSettingsProfileUnsavedChangesGuard(profileDraftDirty, handleBlockedNavigation);
  const requestTabNavigation = (tab: typeof activeTab) => {
    if (tab === activeTab) return;
    if (profileDraftDirty) {
      const next = new URLSearchParams(searchParams.toString());
      next.set('view', tab);
      setPendingNavigationHref(`${pathname}?${next.toString()}`);
      return;
    }
    setActiveTab(tab);
  };
  const cancelPendingNavigation = () => setPendingNavigationHref(null);
  const confirmPendingNavigation = () => {
    if (!pendingNavigationHref) return;
    const destination = pendingNavigationHref;
    setPendingNavigationHref(null);
    setLocalActiveTab(null);
    setProfileDraftDirty(false);
    router.push(destination, { scroll: false });
  };
  const activeLabelKey = ADMIN_PROFILE_NAVIGATION_ITEMS.find((item) => item.id === activeTab)?.labelKey
    ?? (activeTab === 'sessions' ? 'NAV_SESSIONS' : activeTab === 'history' ? 'NAV_HISTORY' : activeTab === 'security' ? 'NAV_SECURITY' : 'NAV_PROFILE');
  const getTabLabel = (item: AdminProfileNavigationItem) => {
    if (typeof t.has === 'function' && !t.has(item.labelKey)) return item.label;
    const localized = t(item.labelKey);
    return localized && localized !== item.labelKey && !localized.includes('.') ? localized : item.label;
  };

  return (
    <AdminErrorBoundary
      title={t('ROUTE_ERROR_TITLE')}
      description={t('ROUTE_ERROR_DESCRIPTION')}
      retryLabel={t('ROUTE_TRY_AGAIN')}
    >
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">

      <header className="relative flex flex-col gap-3 rounded-2xl border border-border bg-card p-6 shadow-card backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-focus bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary-text">
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              {tOr('BADGE_ADMIN_PROFILE', 'Admin Profile & Preferences')}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-success-text bg-success-bg border border-success px-2.5 py-0.5 rounded-full">
              <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
              {tOr('BADGE_LIVE_WORKSPACE', 'Live Workspace')}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('PAGE_TITLE')}</h1>
          <p className="text-sm text-text-secondary">{t('PAGE_SUBTITLE')}</p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="min-w-0">
          <nav
            className="rounded-2xl border border-border bg-card p-2 shadow-card flex gap-1.5 overflow-x-auto lg:flex-col lg:gap-1"
            aria-label={t('NAV_LABEL')}
          >
            {ADMIN_PROFILE_NAVIGATION_ITEMS.map((item) => {
              const Icon = item.icon;
              const selected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`admin_profile-AdminProfilePage-navigation-${item.id}`}
                  onClick={() => requestTabNavigation(item.id)}
                  aria-current={selected ? 'page' : undefined}
                  aria-pressed={selected}
                  className={`admin-tab-button group flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold motion-safe:transition-colors lg:w-full ${
                    selected
                      ? 'admin-tab-button-active bg-primary text-on-primary shadow-card hover:bg-primary-hover'
                      : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                  }`}
                >
                  <span data-testid={`admin_profile-AdminSettingsProfileMain-navigation-${item.id}`} className="contents">
                    <Icon
                      size={17}
                      strokeWidth={2}
                      className={`shrink-0 motion-safe:transition-colors ${selected ? 'text-on-primary' : 'text-text-secondary group-hover:text-primary-text'}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{getTabLabel(item)}</span>
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0">
          <>
              {activeTab === 'profile' && <AdminSettingsProfileReadOnlyPanels view="profile" />}
              {activeTab === 'library' && <AdminSettingsProfileLibraryForm onDirtyChange={setProfileDraftDirty} />}
              {activeTab === 'subscription' && <AdminSettingsProfileReadOnlyPanels view="subscription" />}
              {activeTab === 'edit' && <AdminProfileEditForm onDirtyChange={setProfileDraftDirty} />}
              {activeTab === 'password' && (
                <div className="space-y-6">
                  {forcePasswordReset && (
                    <div role="alert" className="rounded-xl border border-warning bg-warning-bg px-4 py-3 text-xs sm:text-sm font-medium text-warning-text">
                      {tOr('FORCE_RESET_ALERT', 'You signed in with a temporary password created by Superadmin. Please set a new password below to continue to your Admin Portal.')}
                    </div>
                  )}
                  <AdminProfilePasswordForm onDirtyChange={setProfileDraftDirty} />
                  <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8" aria-labelledby="admin-profile-password-policy-title">
                    <div className="flex items-center gap-3 border-b border-border pb-5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-focus bg-primary-subtle text-primary-text">
                        <Lock size={18} aria-hidden="true" />
                      </div>
                      <div>
                        <h2 id="admin-profile-password-policy-title" className="text-base font-bold text-text-primary sm:text-lg">
                          {t('PASSWORD_EXPIRY')}
                        </h2>
                        <p className="mt-0.5 text-xs text-text-secondary sm:text-sm">
                          {t('PASSWORD_EXPIRY_DESCRIPTION')}
                        </p>
                      </div>
                    </div>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface-highlight p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-input text-text-secondary">
                          <BellRing size={16} aria-hidden="true" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-text-primary">{t('NEW_LOGIN_ALERTS')}</h3>
                          <p className="mt-0.5 text-xs text-text-secondary">{t('NEW_LOGIN_ALERTS_DESCRIPTION')}</p>
                        </div>
                      </div>
                      <Link
                        href={ADMIN_SETTINGS_PROFILE_ROUTES.SECURITY}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3.5 py-2 text-xs font-semibold text-primary-text hover:bg-surface-hover"
                      >
                        <span>{tOr('BTN_MANAGE_SECURITY', 'Manage Security Policies')}</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </section>
                </div>
              )}
              {activeTab === 'sessions' && <AdminSettingsProfileReadOnlyPanels view="sessions" />}
              {activeTab === 'history' && <AdminSettingsProfileReadOnlyPanels view="history" />}
              {activeTab === 'security' && (
                <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8" aria-labelledby="admin-profile-security-settings-title">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-focus bg-primary-subtle text-primary-text">
                        <ShieldAlert size={18} aria-hidden="true" />
                      </div>
                      <div>
                        <h2 id="admin-profile-security-settings-title" className="text-base font-bold text-text-primary sm:text-lg">
                          {t('SECURITY_SETTINGS_TITLE')}
                        </h2>
                        <p className="mt-0.5 text-xs text-text-secondary sm:text-sm">
                          {tOr('SECURITY_DESC_LIVE', 'Configure tenant lockout rules, MFA requirements, active sessions, and anti-fraud audit logs.')}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={ADMIN_SETTINGS_PROFILE_ROUTES.SECURITY}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover"
                    >
                      <span>{tOr('BTN_OPEN_SECURITY', 'Open Library Security')}</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </section>
              )}
            </>
        </div>
      </div>
      <AdminSettingsProfileUnsavedChangesDialog
        open={pendingNavigationHref !== null}
        onOpenChange={(open) => { if (!open) cancelPendingNavigation(); }}
        onStay={cancelPendingNavigation}
        onLeave={confirmPendingNavigation}
      />
    </div>
    </AdminErrorBoundary>
  );
}
