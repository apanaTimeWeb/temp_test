'use client';
/** Responsibility: Superadmin Shell Header; keep this view focused on its named module UI responsibility and delegate domain/state logic to module-owned hooks. */
import type { SuperadminNavigationHeaderProps } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/types/SuperadminNavigationShellTypes';
import { useSuperadminNavigationShellHeaderMenus } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/hooks/useSuperadminNavigationShellHeaderMenus';
import { SUPERADMIN_NAVIGATION_OPEN_COMMAND_PALETTE_EVENT } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/constants/SuperadminNavigationShellCommandPaletteConstants';
import { Search, Menu, Bell, LogOut, Shield, ChevronDown, User } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { clearAuthState } from '@/lib/auth';
import { readBrowserStorageItem, writeBrowserStorageItem } from '@/lib/browserStorage';
import { SUPERADMIN_NAVIGATION_SHELL_ROUTES as __SUPERADMIN_NAVIGATION_SHELL_ROUTES } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_shell.url_config';
import Link from 'next/link';
import { SUPERADMIN_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_routes';
import { toast } from 'sonner';
import { signOutNavigationShell } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/api/superadmin_navigation_shell.api';
import SuperadminNavigationShellAlertsDropdown, { type SystemAlert, DEFAULT_SYSTEM_ALERTS } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/components/SuperadminNavigationShellAlertsDropdown';
import SuperadminNavigationShellSignoutModal from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/components/SuperadminNavigationShellSignoutModal';

export default function SuperadminNavigationShellHeader({
  onMenuClick,
  menuExpanded,
  density,
  onDensityChange,
  userName: propUserName,
  userEmail: propUserEmail,
  userRole: propUserRole,
  userStatus: propUserStatus,
  alerts: propAlerts,
  unreadAlertsCount: propUnreadAlertsCount,
  isLoadingAlerts = false,
  alertsError = '',
  onRefreshAlerts,
  onMarkAlertRead,
  onMarkAllAlertsRead,
}: SuperadminNavigationHeaderProps) {
  const t = useTranslations('SUPERADMIN_SHELL');
  const router = useRouter();
  const { notifOpen, setNotifOpen, notifRef, notificationButtonRef } = useSuperadminNavigationShellHeaderMenus();
  const [showLogout, setShowLogout] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [hour, setHour] = useState<number>(-1);
  const [storedUserName, setStoredUserName] = useState<string>('Super Admin');
  const [localAlerts, setLocalAlerts] = useState<SystemAlert[]>(DEFAULT_SYSTEM_ALERTS);
  const logoutTriggerRef = useRef<HTMLButtonElement | null>(null);
  const accountRef = useRef<HTMLDivElement | null>(null);

  const userName = propUserName && propUserName.trim().length > 0 ? propUserName : storedUserName;
  const userEmail = propUserEmail ?? '';
  const userRole = propUserRole ?? 'SUPERADMIN';
  const userStatus = propUserStatus ?? 'ACTIVE';
  const alerts = propAlerts ?? localAlerts;
  const unreadAlertsCount =
    typeof propUnreadAlertsCount === 'number'
      ? propUnreadAlertsCount
      : alerts.filter((a) => a.unread).length;

  const handleMarkAllRead = () => {
    if (onMarkAllAlertsRead) {
      void onMarkAllAlertsRead();
    } else {
      setLocalAlerts((prev) => prev.map((a) => ({ ...a, unread: false })));
    }
    toast.success('All notifications marked as read', {
      id: 'superadmin:navigation_shell:mark-all-read',
    });
  };

  const handleMarkAlertRead = (id: string, link?: string) => {
    if (onMarkAlertRead) {
      void onMarkAlertRead(id);
    } else {
      setLocalAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, unread: false } : a)));
    }
    if (link) {
      setNotifOpen(false);
      router.push(link);
    }
  };

  useEffect(() => {
    setHour(new Date().getHours());
    try {
      const storedResult = readBrowserStorageItem('user');
      if (storedResult.available && storedResult.value) {
        const parsed = JSON.parse(storedResult.value);
        if (
          parsed?.name &&
          typeof parsed.name === 'string' &&
          !parsed.name.includes('.') &&
          !parsed.name.includes('_') &&
          !parsed.name.toUpperCase().startsWith('SUPERADMIN')
        ) {
          setStoredUserName(parsed.name);
        } else {
          setStoredUserName('Super Admin');
        }
      }
    } catch {
      // safe fallback
    }
  }, []);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close modals & menus on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowLogout(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const greeting =
    hour < 0
      ? 'Welcome'
      : hour < 12
        ? 'Good Morning'
        : hour < 17
          ? 'Good Afternoon'
          : hour < 21
            ? 'Good Evening'
            : 'Good Night';

  const handleSignOut = async () => {
    try {
      await signOutNavigationShell();
    } catch {
      // Best-effort backend session revocation; always clear local credentials cleanly.
    }
    try {
      if (typeof window !== 'undefined') {
        clearAuthState();
        try {
          writeBrowserStorageItem('access_token', '');
        } catch {
          // ignore if storage unavailable
        }
      }
    } catch {
      // safe fallback
    }
    setShowLogout(false);
    router.push(__SUPERADMIN_NAVIGATION_SHELL_ROUTES.SUPERADMIN_NAVIGATION_URLS.AUTH_LOGIN);
  };

  return (
    <header className="sa-header">
      {/* ─── Left: Hamburger + Scope Pill + Search ─── */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="sa-mobile-menu-btn"
          onClick={onMenuClick}
          aria-label={t('COPY.TOGGLE_NAVIGATION_MENU')}
          aria-expanded={menuExpanded}
          aria-controls="superadmin-primary-navigation"
          data-testid="superadmin-navigation-header-toggle-menu-1"
        >
          <Menu size={18} aria-hidden="true" />
        </button>

        {/* Search Command Palette Trigger */}
        <button
          type="button"
          className="sa-header-search group relative text-left"
          onClick={() => window.dispatchEvent(new CustomEvent(SUPERADMIN_NAVIGATION_OPEN_COMMAND_PALETTE_EVENT))}
          aria-haspopup="dialog"
          aria-label={t('COPY.OPEN_COMMAND_PALETTE')}
          data-testid="superadmin-navigation-header-open-command-palette-2"
        >
          <Search size={15} aria-hidden="true" className="text-text-secondary group-hover:text-primary-text motion-safe:transition-colors shrink-0" />
          <span className="sa-command-palette-trigger-label text-xs text-text-secondary w-full truncate">{t('COPY.SEARCH_OR_JUMP_TO')}</span>
          <span className="sa-command-palette-trigger-shortcut absolute right-2.5 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1 bg-surface border border-border rounded px-1.5 py-0.5 pointer-events-none">
            <span className="text-xs font-semibold text-text-secondary">Ctrl K</span>
          </span>
        </button>
      </div>

      {/* ─── Right: Theme + Notifs + Account Profile ─── */}
      <div className="sa-header-right flex items-center gap-3">
        <ThemeToggle />

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            ref={notificationButtonRef}
            type="button"
            className="sa-header-notif-btn relative cursor-pointer"
            aria-label={unreadAlertsCount > 0 ? `${unreadAlertsCount} unread system notifications` : 'System notifications'}
            aria-expanded={notifOpen}
            aria-controls="superadmin-notifications-dropdown"
            onClick={() => setNotifOpen(!notifOpen)}
            data-testid="superadmin-navigation-header-notifications-8"
          >
            <Bell size={18} aria-hidden="true" />
            {unreadAlertsCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold text-on-primary shadow-card ring-2 ring-focus-ring">
                {unreadAlertsCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <SuperadminNavigationShellAlertsDropdown
              alerts={alerts}
              unreadAlertsCount={unreadAlertsCount}
              isLoading={isLoadingAlerts}
              errorMessage={alertsError}
              onRefresh={onRefreshAlerts}
              onMarkAllRead={handleMarkAllRead}
              onMarkAlertRead={handleMarkAlertRead}
              onClose={() => setNotifOpen(false)}
              t={t}
            />
          )}
        </div>

        {/* Account Avatar with Dynamic Greeting & Dropdown */}
        <div
          className="relative"
          ref={accountRef}
          onMouseEnter={() => setAccountOpen(true)}
          onMouseLeave={() => setAccountOpen(false)}
        >
          <button
            type="button"
            className="sa-avatar-wrapper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            onClick={() => setAccountOpen(o => !o)}
            aria-expanded={accountOpen}
            aria-haspopup="true"
            aria-label={t('COPY.SUPER_ADMIN')}
            data-testid="superadmin-navigation-header-account-11"
          >
            <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xs shadow-card shrink-0" aria-hidden="true">
              <Shield size={17} strokeWidth={2.2} />
            </div>
            <div className="sa-avatar-details hidden sm:flex">
              <span>{greeting}</span>
              <strong>{userName}</strong>
            </div>
            <ChevronDown
              size={13}
              className={`sa-avatar-chevron ${accountOpen ? 'sa-avatar-chevron--open' : ''}`}
              aria-hidden="true"
            />
          </button>

          {accountOpen && (
            <div className="sa-header-account-dropdown" role="menu">
              <div className="p-3 border-b border-border flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0">
                  <Shield size={20} strokeWidth={2.2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-text-primary truncate">{userName}</p>
                  <p className="text-xs text-text-secondary truncate">{userEmail || 'Authenticated Session'}</p>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 py-2 px-3 text-xs border-b border-border">
                <div className="flex items-center justify-between text-text-secondary">
                  <span>Role:</span>
                  <span className="font-semibold text-warning-text">{userRole}</span>
                </div>
                <div className="flex items-center justify-between text-text-secondary">
                  <span>Status:</span>
                  <span className="inline-flex items-center gap-1.5 text-success-text font-medium text-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                    {userStatus}
                  </span>
                </div>
                <div className="flex items-center justify-between text-text-secondary pt-1">
                  <span>Table Density:</span>
                  <button
                    type="button"
                    onClick={() => onDensityChange(density === 'compact' ? 'comfortable' : 'compact')}
                    className="rounded border border-border bg-surface px-2 py-0.5 text-xs font-semibold text-primary-text hover:bg-surface-hover cursor-pointer"
                    data-testid="superadmin-navigation-header-density-toggle"
                  >
                    {density === 'compact' ? 'Compact' : 'Comfortable'}
                  </button>
                </div>
              </div>

              <Link
                href={SUPERADMIN_NAVIGATION_ROUTES.profile_overview}
                className="sa-header-account-item"
                onClick={() => setAccountOpen(false)}
                data-testid="superadmin-navigation-header-profile-12"
              >
                <User size={14} strokeWidth={2} />
                <span>{t('COPY.MY_PROFILE')}</span>
              </Link>

              <div className="sa-header-account-divider" />

              <button
                type="button"
                className="sa-header-account-item sa-header-account-item--danger"
                onClick={(e) => {
                  logoutTriggerRef.current = e.currentTarget as HTMLButtonElement;
                  setAccountOpen(false);
                  setShowLogout(true);
                }}
                data-testid="superadmin-navigation-header-logout-13"
              >
                <LogOut size={14} strokeWidth={2} />
                <span>{t('COPY.LOG_OUT')}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Logout confirm modal (Admin Parity Design) */}
      <SuperadminNavigationShellSignoutModal
        show={showLogout}
        onClose={() => setShowLogout(false)}
        onConfirm={() => { void handleSignOut(); }}
        userName={userName}
        userEmail={userEmail}
        userRole={userRole}
        t={t}
      />
    </header>
  );
}
