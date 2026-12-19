'use client';

// RESPONSIBILITY: Renders the top header for the admin module.
// DATA FLOW: AdminShellRoute -> AdminShellHeader

import {
  fetchAdminNavigationNotifications,
  markAdminNavigationNotificationRead,
  markAllAdminNavigationNotificationsRead,
} from '@/app/frontend_admin/admin_navigation/navigation_shell/api/admin_navigation_shell.api';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { AdminShellLogoutModal } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminShellLogoutModal';
import {
AdminShellNotificationsMenu,
type AdminShellHeaderNotificationItem,
} from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminShellNotificationsMenu';
import { AdminShellProfileMenu } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminShellProfileMenu';
import { AdminShellThemeToggle } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminShellThemeToggle';
import type { AdminShellHeaderProps } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/types/AdminApplicationInfrastructureApplicationInfrastructureComponentsComponentTypes';
import Button from '@/components/ui/button/Button';
import Select from '@/components/ui/select/Select';
import SelectContent from '@/components/ui/select/SelectContent';
import { SelectItem } from '@/components/ui/select/SelectItem';
import SelectTrigger from '@/components/ui/select/SelectTrigger';
import SelectValue from '@/components/ui/select/SelectValue';
import { clearAuthState, getCurrentUser, revokeSessionBestEffort } from '@/lib/auth';
import { createIdempotencyKey } from '@/lib/api';
import { QueryClientContext } from '@tanstack/react-query';
import { Building2, Menu } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

function clearAdminClientSession(): void {
  clearAuthState('admin');
}

export function AdminShellHeader({ onMobileOpen, collapsed, initialNotifications }: AdminShellHeaderProps) {
  const t = useTranslations('ADMIN_SHELL');
  const router = useRouter();
  const queryClient = useContext(QueryClientContext);
  const { branches, selectedBranchId, setSelectedBranchId } = useAdminBranch();
  const markAllReadIntentKeyRef = useRef<string | null>(null);
  const markReadIntentKeysRef = useRef<Map<string, string>>(new Map());
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminShellHeaderNotificationItem[]>(() => initialNotifications ?? []);
  const [hour, setHour] = useState<number>(-1);
  const [userName, setUserName] = useState<string>('Admin');
  const [userEmail, setUserEmail] = useState<string>('');
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notificationsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHour(new Date().getHours());
    try {
      const parsed = getCurrentUser('admin') as {
        displayName?: unknown;
        name?: unknown;
        email?: unknown;
      } | null;
      if (parsed) {
        const resolvedName =
          typeof parsed?.displayName === 'string' && parsed.displayName.trim()
            ? parsed.displayName.trim()
            : typeof parsed?.name === 'string' && parsed.name.trim()
              ? parsed.name.trim()
              : '';
        if (resolvedName) {
          setUserName(resolvedName);
        }
        if (typeof parsed?.email === 'string' && parsed.email.trim()) {
          setUserEmail(parsed.email.trim());
        }
      }
    } catch {
      // fallback to default
    }
  }, []);

  useEffect(() => {
    if (initialNotifications) return;
    let active = true;
    void fetchAdminNavigationNotifications(selectedBranchId)
      .then((res) => {
        if (!active || !res.success || !Array.isArray(res.data)) return;
        setNotifications(res.data as AdminShellHeaderNotificationItem[]);
      })
      .catch(() => {
        // Notification bell preserves loaded items silently if network unavailable
      });
    return () => {
      active = false;
    };
  }, [initialNotifications, selectedBranchId]);

  const greeting =
    hour < 0
      ? (t('WELCOME') || 'Welcome')
      : hour < 12
        ? t('GOOD_MORNING')
        : hour < 17
          ? t('GOOD_AFTERNOON')
          : hour < 21
            ? t('GOOD_EVENING')
            : (t('GOOD_NIGHT') || 'Good Night');

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllAsRead = async () => {
    const previous = notifications;
    const intentKey = markAllReadIntentKeyRef.current ?? createIdempotencyKey();
    markAllReadIntentKeyRef.current = intentKey;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (!initialNotifications) {
      try {
        const res = await markAllAdminNavigationNotificationsRead(selectedBranchId, intentKey);
        if (!res.success) {
          setNotifications(previous);
          toast.error(t('NOTIFICATIONS_MARK_READ_FAILED') || 'Failed to update notification status. Please try again.', {
            id: 'admin-shell-mark-all-read-error',
          });
          return;
        }
        markAllReadIntentKeyRef.current = null;
      } catch {
        setNotifications(previous);
        toast.error(t('NOTIFICATIONS_MARK_READ_FAILED') || 'Failed to update notification status. Please try again.', {
          id: 'admin-shell-mark-all-read-error',
        });
        return;
      }
    } else {
      markAllReadIntentKeyRef.current = null;
    }
    toast.success(t('NOTIFICATIONS_MARKED_READ') || 'All notifications marked as read', {
      id: 'admin-shell-mark-all-read',
    });
  };

  const handleMarkAsRead = async (id: string) => {
    const previous = notifications;
    const existingKey = markReadIntentKeysRef.current.get(id);
    const intentKey = existingKey ?? createIdempotencyKey();
    markReadIntentKeysRef.current.set(id, intentKey);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (!initialNotifications) {
      try {
        const res = await markAdminNavigationNotificationRead(id, intentKey);
        if (!res.success) {
          setNotifications(previous);
          toast.error(t('NOTIFICATIONS_MARK_READ_FAILED') || 'Failed to update notification status. Please try again.', {
            id: 'admin-shell-mark-read-error',
          });
          return;
        }
        markReadIntentKeysRef.current.delete(id);
      } catch {
        setNotifications(previous);
        toast.error(t('NOTIFICATIONS_MARK_READ_FAILED') || 'Failed to update notification status. Please try again.', {
          id: 'admin-shell-mark-read-error',
        });
      }
    } else {
      markReadIntentKeysRef.current.delete(id);
    }
  };

  const handleSignOut = useCallback(() => {
    void revokeSessionBestEffort('admin');
    clearAdminClientSession();
    queryClient?.clear();
    toast.success(t('SIGNED_OUT_SUCCESS') || 'Signed out successfully', {
      id: 'admin-shell-sign-out',
    });
    setShowLogoutModal(false);
    router.replace('/public_auth/auth_sign_in');
  }, [queryClient, router, t]);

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

  return (
    <header className={`admin-header ${collapsed ? 'admin-header-collapsed' : 'admin-header-expanded'}`} data-testid="admin-header">
      <div className="admin-header-left flex items-center gap-3">
        <Button
          data-testid="admin_header-AdminShellHeader-control-001"
          variant="ghost"
          size="icon"
          className="admin-mobile-menu-btn"
          onClick={() => onMobileOpen?.()}
          aria-label={t('OPEN_MENU')}
        >
          <Menu size={18} strokeWidth={2} aria-hidden="true" />
        </Button>

        <div className="admin-header-branch-pill">
          <Building2 size={16} className="admin-header-branch-icon" aria-hidden="true" />
          <Select value={selectedBranchId} onValueChange={setSelectedBranchId}>
            <SelectTrigger
              className="admin-header-branch-select w-36 sm:w-48 min-h-11 text-xs sm:text-sm font-semibold border-0 bg-transparent text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-none"
              aria-label={t('SELECT_BRANCH')}
            >
              <SelectValue placeholder={t('SELECT_BRANCH')} />
            </SelectTrigger>
            <SelectContent className="border border-border bg-overlay text-text-primary shadow-dialog">
              <SelectItem value="all">{t('ALL_BRANCHES')}</SelectItem>
              {branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="admin-header-right flex items-center gap-2.5 sm:gap-3">
        <AdminShellThemeToggle />

        <AdminShellNotificationsMenu
          menuRef={notificationsMenuRef}
          isOpen={isNotificationsOpen}
          notifications={notifications}
          unreadCount={unreadCount}
          labels={{
            title: t('NOTIFICATIONS_TITLE') || 'Notifications',
            dropdownLabel: t('NOTIFICATIONS_DROPDOWN') || 'Notifications Dropdown',
            unreadAriaLabel:
              unreadCount === 1
                ? t('NOTIFICATIONS_UNREAD_SINGLE') || '1 unread notification'
                : unreadCount > 0
                  ? `${unreadCount} ${t('NOTIFICATIONS_UNREAD_MULTIPLE') || 'unread notifications'}`
                  : t('NOTIFICATIONS_TITLE') || 'Notifications',
            newBadgeSuffix: t('NOTIFICATIONS_NEW') || 'New',
            allCaughtUp: t('NOTIFICATIONS_ALL_CAUGHT_UP') || 'All caught up',
            markAllRead: t('NOTIFICATIONS_MARK_ALL_READ') || 'Mark all read',
            viewAll: t('NOTIFICATIONS_VIEW_ALL') || 'View All in Notification Center',
            emptyState: t('NOTIFICATIONS_EMPTY') || 'No notifications yet',
          }}
          onToggleOpen={() => {
            setIsNotificationsOpen((prev) => !prev);
            setIsProfileOpen(false);
          }}
          onClose={() => setIsNotificationsOpen(false)}
          onMarkAllRead={handleMarkAllAsRead}
          onMarkAsRead={handleMarkAsRead}
        />

        <AdminShellProfileMenu
          menuRef={profileMenuRef}
          isOpen={isProfileOpen}
          userName={userName}
          userEmail={userEmail}
          greeting={greeting}
          profileTooltip={userEmail ? `${userName} (${userEmail})` : userName}
          administratorLabel={t('ADMINISTRATOR')}
          myProfileLabel={t('MY_PROFILE') ?? 'My Profile'}
          logOutLabel={t('LOG_OUT')}
          roleLabel={t('ROLE_LABEL') || 'Role:'}
          statusLabel={t('STATUS_LABEL') || 'Status:'}
          onlineLabel={t('STATUS_ONLINE') || 'Online'}
          onToggleOpen={() => {
            setIsProfileOpen((prev) => !prev);
            setIsNotificationsOpen(false);
          }}
          onClose={() => setIsProfileOpen(false)}
          onLogoutClick={() => {
            setIsProfileOpen(false);
            setShowLogoutModal(true);
          }}
        />
      </div>

      <AdminShellLogoutModal
        open={showLogoutModal}
        userName={userName}
        userEmail={userEmail}
        administratorLabel={t('ADMINISTRATOR')}
        title={t('LOG_OUT_TITLE')}
        description={t('LOG_OUT_DESCRIPTION')}
        cancelLabel={t('CANCEL')}
        confirmLabel={t('LOG_OUT')}
        onCancel={() => setShowLogoutModal(false)}
        onConfirm={handleSignOut}
      />
    </header>
  );
}

export type { AdminShellHeaderProps };
