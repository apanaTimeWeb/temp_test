'use client';
// RESPONSIBILITY: Render the navigation header and its navigation context. It does not own backend persistence or cross-feature business logic.
import { useTranslations } from 'next-intl';

import {
  ManagerNavigationNotificationsPopover,
  type ManagerHeaderNotificationItem,
} from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNotificationsPopover';
import { ManagerNavigationSidebarLogoutModal } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationSidebarLogoutModal';
import { useManagerNavigationNotifications } from '@/app/frontend_manager/manager_navigation/navigation/hooks/useManagerNavigationNotifications';
import type { ManagerNavigationHeaderProps } from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';
import { ThemeToggle } from '@/components/ThemeToggle';
import { readBrowserStorageItem } from '@/lib/browserStorage';
import { Building2, ChevronDown, LogOut, Menu, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
export type { ManagerHeaderNotificationItem, ManagerNavigationHeaderProps };

export default function ManagerNavigationHeader({ collapsed, onMobileOpen }: ManagerNavigationHeaderProps) {
  const tManagerUi = useTranslations('manager.manager_navigation.ui');
  const [hour, setHour] = useState<number>(-1);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const { notifications, unreadCount, markAllAsRead: handleMarkAllAsRead, markAsRead: handleMarkAsRead } = useManagerNavigationNotifications();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [userName, setUserName] = useState<string>('Branch Manager');
  const [userEmail, setUserEmail] = useState<string>('');
  const [branchLabel, setBranchLabel] = useState<string>('Main Branch');
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notificationsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const storedResult = readBrowserStorageItem('user');
      if (storedResult.available && storedResult.value) {
        const parsed = JSON.parse(storedResult.value) as {
          displayName?: unknown;
          name?: unknown;
          email?: unknown;
          branchName?: unknown;
          libraryName?: unknown;
        };
        const resolvedName =
          typeof parsed?.displayName === 'string' && parsed.displayName.trim()
            ? parsed.displayName.trim()
            : typeof parsed?.name === 'string' && parsed.name.trim()
              ? parsed.name.trim()
              : '';
        if (resolvedName) setUserName(resolvedName);
        if (typeof parsed?.email === 'string' && parsed.email.trim()) setUserEmail(parsed.email.trim());
        const resolvedBranch =
          typeof parsed?.branchName === 'string' && parsed.branchName.trim()
            ? parsed.branchName.trim()
            : typeof parsed?.libraryName === 'string' && parsed.libraryName.trim()
              ? parsed.libraryName.trim()
              : '';
        if (resolvedBranch) setBranchLabel(resolvedBranch);
      }
    } catch {
      // safe fallback
    }
  }, []);

  useEffect(() => {
    setHour(new Date().getHours());
  }, []);

  // Close menus when clicking outside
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

  // Close menus and modal when pressing Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowLogoutModal(false);
        setIsProfileOpen(false);
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const greeting = hour < 0 ? tManagerUi('greeting_welcome') : hour < 12 ? tManagerUi('greeting_good_morning') : hour < 17 ? tManagerUi('greeting_good_afternoon') : hour < 21 ? tManagerUi('greeting_good_evening') : tManagerUi('greeting_good_night');

  return (
    <>
      <header className={`mgr-header${collapsed ? ' mgr-header-collapsed' : ''}`} data-testid="manager-header">
      <div className="mgr-header-left">
        <button type="button" className="mgr-mobile-menu-btn" data-testid="manager-mobile-menu-open" onClick={onMobileOpen} aria-label={tManagerUi('open_menu')}>
          <Menu size={18} strokeWidth={2} />
        </button>
        <div className="mgr-header-titles">
          <div className="mgr-header-branch-pill">
            <Building2 size={16} className="mgr-header-branch-icon" aria-hidden="true" />
            <span className="mgr-header-branch-name">{tManagerUi('central_library') || 'Central Library'}</span>
            <span className="mgr-header-branch-badge">{branchLabel}</span>
          </div>
        </div>
      </div>

      <div className="mgr-header-right">
        <ThemeToggle />

        <ManagerNavigationNotificationsPopover
          menuRef={notificationsMenuRef}
          isOpen={isNotificationsOpen}
          notifications={notifications}
          unreadCount={unreadCount}
          onToggleOpen={() => {
            setIsNotificationsOpen((prev) => !prev);
            setIsProfileOpen(false);
          }}
          onClose={() => setIsNotificationsOpen(false)}
          onMarkAllAsRead={handleMarkAllAsRead}
          onMarkAsRead={handleMarkAsRead}
        />

        <div
          ref={profileMenuRef}
          className="mgr-avatar-container"
          onMouseEnter={() => {
            setIsProfileOpen(true);
            setIsNotificationsOpen(false);
          }}
          onMouseLeave={() => setIsProfileOpen(false)}
        >
          <button
            type="button"
            className="mgr-avatar-wrapper"
            onClick={() => {
              setIsProfileOpen((prev) => !prev);
              setIsNotificationsOpen(false);
            }}
            aria-expanded={isProfileOpen}
            aria-haspopup="true"
            aria-label={tManagerUi('manager_account_menu') || 'Manager account menu'}
            data-testid="manager-account-menu-trigger"
          >
            <div className="mgr-avatar mgr-avatar-header" aria-hidden="true">
              <User size={18} strokeWidth={2} />
            </div>
            <div className="mgr-avatar-details">
              <span>{greeting}</span>
              <strong>{userName}</strong>
            </div>
            <ChevronDown
              size={13}
              className={`mgr-avatar-chevron ${isProfileOpen ? 'mgr-avatar-chevron--open' : ''}`}
              aria-hidden="true"
            />
          </button>

          {isProfileOpen && (
            <div
              className="mgr-profile-dropdown"
              role="menu"
              aria-label={tManagerUi('manager_account_menu') || 'Manager account menu'}
            >
              <div className="mgr-profile-dropdown-header">
                <div className="mgr-profile-dropdown-avatar" aria-hidden="true">
                  <User size={20} strokeWidth={2.2} />
                </div>
                <div className="mgr-profile-dropdown-meta">
                  <p className="mgr-profile-dropdown-name">{userName}</p>
                  <p className="mgr-profile-dropdown-email">{userEmail || '—'}</p>
                </div>
              </div>

              <div className="mgr-profile-dropdown-divider" />

              <div className="mgr-profile-dropdown-info">
                <div className="mgr-profile-info-row">
                  <span className="mgr-profile-info-label">Role:</span>
                  <span className="mgr-profile-info-value">Manager</span>
                </div>
                <div className="mgr-profile-info-row">
                  <span className="mgr-profile-info-label">Status:</span>
                  <span className="mgr-profile-status-pill">
                    <span className="mgr-status-pulse-dot" aria-hidden="true" />
                    Online
                  </span>
                </div>
              </div>

              <div className="mgr-profile-dropdown-divider" />

              <div className="mgr-profile-dropdown-footer">
                <button
                  type="button"
                  className="mgr-profile-logout-btn"
                  onClick={() => {
                    setIsProfileOpen(false);
                    setShowLogoutModal(true);
                  }}
                  data-testid="manager-logout-open"
                >
                  <LogOut size={14} strokeWidth={2} />
                  <span>{tManagerUi('log_out') || 'Log out'}</span>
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
      userName={userName}
      userEmail={userEmail}
    />
  </>
);
}
