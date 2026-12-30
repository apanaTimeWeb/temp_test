'use client';
// RESPONSIBILITY: Render the manager navigation header with branch pill, theme toggle, notifications popover, and profile menu.

import { ManagerNavigationLanguageToggle } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationLanguageToggle';
import { ManagerNavigationNotificationsPopover } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNotificationsPopover';
import { ManagerNavigationSidebarLogoutModal } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationSidebarLogoutModal';
import { useManagerNavigationNotifications } from '@/app/frontend_manager/manager_navigation/navigation/hooks/useManagerNavigationNotifications';
import { useManagerNavigationSessionProfile } from '@/app/frontend_manager/manager_navigation/navigation/hooks/useManagerNavigationSessionProfile';
import type { ManagerNavigationHeaderProps } from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';
import { ThemeToggle } from '@/components/ThemeToggle';
import { getAuthToken } from '@/lib/auth';
import { displayValue } from '@/lib/display_value';
import { Building2, ChevronDown, LogOut, Menu, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

export default function ManagerNavigationHeader({ collapsed, onMobileOpen }: ManagerNavigationHeaderProps) {
  const tManagerUi = useTranslations('manager.manager_navigation.ui');
  const [hour, setHour] = useState<number>(-1);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [avatarBlobUrl, setAvatarBlobUrl] = useState<string | null>(null);

  const profileMenuRef = useRef<HTMLDivElement>(null);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);
  const notificationsMenuRef = useRef<HTMLDivElement>(null);

  const sessionProfile = useManagerNavigationSessionProfile();
  const {
    notifications,
    unreadCount,
    isPending: isNotificationsPending,
    isError: isNotificationsError,
    isMarkingAllRead,
    markAllAsRead: handleMarkAllAsRead,
    markAsRead: handleMarkAsRead,
    refetch: refetchNotifications,
  } = useManagerNavigationNotifications(
    {
      tenantId: sessionProfile.tenantId,
      branchId: sessionProfile.branchId,
      userId: sessionProfile.userId,
    },
    { enabled: sessionProfile.isReady },
  );

  const displayName = sessionProfile.userName || tManagerUi('manager');
  const primaryWorkspaceName =
    sessionProfile.libraryName || sessionProfile.branchLabel || tManagerUi('library_os');
  const displayBranch =
    sessionProfile.libraryName && sessionProfile.branchLabel
      ? sessionProfile.branchLabel
      : sessionProfile.branchId
        ? tManagerUi('current_branch')
        : tManagerUi('all_branches');

  // Dependency rationale: compute client local hour once after mount to avoid SSR hydration mismatch.
  useEffect(() => {
    setHour(new Date().getHours());
  }, []);

  // Dependency rationale: fetch private manager photo with Bearer header into an object URL and revoke on cleanup.
  useEffect(() => {
    const photoUrl = sessionProfile.photoUrl;
    if (!photoUrl) {
      setAvatarBlobUrl(null);
      return;
    }
    let active = true;
    let created: string | null = null;
    const token = getAuthToken('manager');
    fetch(photoUrl, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then((res) => {
        if (!res.ok) throw new Error('MANAGER_PHOTO_LOAD_FAILED');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        created = URL.createObjectURL(blob);
        setAvatarBlobUrl(created);
      })
      .catch(() => {
        if (active) setAvatarBlobUrl(null);
      });
    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [sessionProfile.photoUrl]);

  // Dependency rationale: register document click-outside listener once for header popovers.
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setIsProfileOpen(false);
      }
      if (notificationsMenuRef.current && !notificationsMenuRef.current.contains(target)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Dependency rationale: register Escape key handler once to close open header menus and restore trigger focus.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowLogoutModal(false);
        setIsProfileOpen((wasOpen) => {
          if (wasOpen) profileTriggerRef.current?.focus();
          return false;
        });
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const getGreeting = (): string => {
    if (hour < 0) return tManagerUi('greeting_welcome');
    if (hour < 12) return tManagerUi('greeting_good_morning');
    if (hour < 17) return tManagerUi('greeting_good_afternoon');
    if (hour < 21) return tManagerUi('greeting_good_evening');
    return tManagerUi('greeting_good_night');
  };

  return (
    <>
      <header className={`mgr-header${collapsed ? ' mgr-header-collapsed' : ''}`} data-testid="manager-header">
        <div className="mgr-header-left">
          <button
            type="button"
            className="mgr-mobile-menu-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="manager-mobile-menu-open"
            onClick={onMobileOpen}
            aria-label={tManagerUi('open_menu')}
          >
            <Menu size={18} strokeWidth={2} aria-hidden="true" />
          </button>
          <div className="mgr-header-titles">
            <div className="mgr-header-branch-pill">
              <Building2 size={18} strokeWidth={2} className="mgr-header-branch-icon" aria-hidden="true" />
              <span className="mgr-header-branch-name">{primaryWorkspaceName}</span>
              <span className="mgr-header-branch-badge">{displayBranch}</span>
            </div>
          </div>
        </div>

        <div className="mgr-header-right">
          <ManagerNavigationLanguageToggle className="hidden sm:inline-flex" />
          <ThemeToggle />

          <ManagerNavigationNotificationsPopover
            menuRef={notificationsMenuRef}
            isOpen={isNotificationsOpen}
            notifications={notifications}
            unreadCount={unreadCount}
            isPending={isNotificationsPending}
            isError={isNotificationsError}
            isMarkingAllRead={isMarkingAllRead}
            onToggleOpen={() => {
              setIsNotificationsOpen((prev) => !prev);
              setIsProfileOpen(false);
            }}
            onClose={() => setIsNotificationsOpen(false)}
            onMarkAllAsRead={handleMarkAllAsRead}
            onMarkAsRead={handleMarkAsRead}
            onRetry={() => void refetchNotifications()}
          />

          <div
            ref={profileMenuRef}
            className="mgr-avatar-container"
          >
            <button
              ref={profileTriggerRef}
              type="button"
              className="mgr-avatar-wrapper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              onClick={() => {
                setIsProfileOpen((prev) => !prev);
                setIsNotificationsOpen(false);
              }}
              aria-expanded={isProfileOpen}
              aria-haspopup="menu"
              aria-label={tManagerUi('manager_account_menu')}
              data-testid="manager-account-menu-trigger"
            >
              <div className="mgr-avatar mgr-avatar-header relative overflow-hidden" aria-hidden={!avatarBlobUrl}>
                {avatarBlobUrl ? (
                  <Image
                    src={avatarBlobUrl}
                    alt={`${displayName} profile photo`}
                    fill
                    sizes="40px"
                    unoptimized
                    onError={() => setAvatarBlobUrl(null)}
                    className="object-cover"
                  />
                ) : (
                  <User size={18} strokeWidth={2} />
                )}
              </div>
              <div className="mgr-avatar-details">
                <span>{getGreeting()}</span>
                <strong>{displayName}</strong>
              </div>
              <ChevronDown
                size={18}
                strokeWidth={2}
                className={`mgr-avatar-chevron ${isProfileOpen ? 'mgr-avatar-chevron--open' : ''}`}
                aria-hidden="true"
              />
            </button>

            {isProfileOpen && (
              <div
                className="mgr-profile-dropdown"
                role="menu"
                aria-label={tManagerUi('manager_account_menu')}
              >
                <div className="mgr-profile-dropdown-header">
                  <div className="mgr-profile-dropdown-avatar relative overflow-hidden" aria-hidden={!avatarBlobUrl}>
                    {avatarBlobUrl ? (
                      <Image
                        src={avatarBlobUrl}
                        alt={`${displayName} profile photo`}
                        fill
                        sizes="44px"
                        unoptimized
                        onError={() => setAvatarBlobUrl(null)}
                        className="object-cover"
                      />
                    ) : (
                      <User size={18} strokeWidth={2} />
                    )}
                  </div>
                  <div className="mgr-profile-dropdown-meta">
                    <p className="mgr-profile-dropdown-name">{displayName}</p>
                    <p className="mgr-profile-dropdown-email">{displayValue(sessionProfile.userEmail)}</p>
                  </div>
                </div>

                <div className="mgr-profile-dropdown-divider" />

                <div className="mgr-profile-dropdown-info">
                  <div className="mgr-profile-info-row">
                    <span className="mgr-profile-info-label">{tManagerUi('role_label')}</span>
                    <span className="mgr-profile-info-value">{tManagerUi('manager')}</span>
                  </div>
                  <div className="mgr-profile-info-row">
                    <span className="mgr-profile-info-label">{tManagerUi('status_label')}</span>
                    <span className="mgr-profile-status-pill">
                      <span className="mgr-status-pulse-dot" aria-hidden="true" />
                      {tManagerUi('status_online')}
                    </span>
                  </div>
                  <ManagerNavigationLanguageToggle variant="menu" />
                </div>

                <div className="mgr-profile-dropdown-divider" />

                <div className="mgr-profile-dropdown-footer">
                  <button
                    type="button"
                    role="menuitem"
                    className="mgr-profile-logout-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    onClick={() => {
                      setIsProfileOpen(false);
                      setShowLogoutModal(true);
                    }}
                    data-testid="manager-logout-open"
                  >
                    <LogOut size={18} strokeWidth={2} aria-hidden="true" />
                    <span>{tManagerUi('log_out')}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <ManagerNavigationSidebarLogoutModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        userName={displayName}
        userEmail={sessionProfile.userEmail}
      />
    </>
  );
}
