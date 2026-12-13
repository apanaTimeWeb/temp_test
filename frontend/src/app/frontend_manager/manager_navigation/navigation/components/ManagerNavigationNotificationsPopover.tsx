'use client';

import { MANAGER_NAVIGATION_NAVIGATION_ROUTES } from '@/app/frontend_manager/manager_navigation/navigation/config/manager_navigation_navigation.url_config';
import { Bell, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { RefObject } from 'react';

export interface ManagerHeaderNotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  category: string;
  priority: 'high' | 'medium' | 'info';
  read: boolean;
  branch: string;
}

interface ManagerNavigationNotificationsPopoverProps {
  menuRef: RefObject<HTMLDivElement>;
  isOpen: boolean;
  notifications: ManagerHeaderNotificationItem[];
  unreadCount: number;
  onToggleOpen: () => void;
  onClose: () => void;
  onMarkAllAsRead: () => void;
  onMarkAsRead: (id: string) => void;
}

export function ManagerNavigationNotificationsPopover({
  menuRef,
  isOpen,
  notifications,
  unreadCount,
  onToggleOpen,
  onClose,
  onMarkAllAsRead,
  onMarkAsRead,
}: ManagerNavigationNotificationsPopoverProps) {
  const tManagerUi = useTranslations('manager.manager_navigation.ui');

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        className="mgr-bell-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : (tManagerUi('notifications') || 'Notifications')}
        title={unreadCount > 0 ? `${unreadCount} unread notifications` : (tManagerUi('notifications') || 'Notifications')}
        data-testid="manager-bell-btn"
      >
        <Bell size={18} strokeWidth={2} aria-hidden="true" />
        {unreadCount > 0 && <span className="mgr-bell-dot" aria-hidden="true" />}
      </button>

      {isOpen && (
        <div
          className="mgr-notifications-dropdown"
          role="region"
          aria-label="Notifications Dropdown"
          data-testid="manager-notifications-dropdown"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-primary/20 bg-primary-subtle">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs uppercase tracking-wider text-text-primary">
                Notifications
              </span>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-primary-subtle border border-primary/40 px-2 py-0.5 text-micro font-semibold text-primary">
                  {unreadCount} New
                </span>
              ) : (
                <span className="rounded-full bg-surface border border-border-default px-2 py-0.5 text-micro font-medium text-text-muted">
                  All caught up
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllAsRead}
                className="text-micro font-medium text-primary hover:opacity-80 motion-safe:transition-colors cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-border-default">
            {notifications.map((item) => (
              <div
                key={item.id}
                onClick={() => onMarkAsRead(item.id)}
                className={`p-3.5 hover:bg-surface motion-safe:transition-colors cursor-pointer flex gap-3 text-left ${
                  !item.read ? 'bg-primary-subtle' : ''
                }`}
              >
                <div className="mt-1 shrink-0">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      !item.read
                        ? item.priority === 'high'
                          ? 'bg-danger shadow-sm'
                          : 'bg-primary shadow-sm'
                        : 'bg-text-muted'
                    }`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <p className={`text-xs font-semibold truncate ${!item.read ? 'text-text-primary' : 'text-text-secondary'}`}>
                      {item.title}
                    </p>
                    <span className="text-micro text-text-muted shrink-0 font-mono">
                      {item.time}
                    </span>
                  </div>
                  <p className="text-micro text-text-muted line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="text-micro px-1.5 py-0.5 rounded bg-surface text-text-secondary border border-border-default font-medium">
                      {item.branch}
                    </span>
                    <span className="text-micro text-primary font-medium">
                      {item.category}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-2 border-t border-primary/20 bg-primary-subtle">
            <Link
              href={MANAGER_NAVIGATION_NAVIGATION_ROUTES.NOTIFICATIONS}
              onClick={onClose}
              data-testid="manager-notifications-view-all"
              className="flex items-center justify-center gap-1.5 w-full py-2 text-xs font-semibold text-primary hover:bg-primary-subtle rounded-xl motion-safe:transition-all"
            >
              <span>View All in Notification Center</span>
              <ChevronRight size={13} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
