'use client';
// RESPONSIBILITY: Render the manager header notifications popover with keyboard-accessible items, empty state, and mark-read actions.

import { MANAGER_NAVIGATION_NAVIGATION_ROUTES } from '@/app/frontend_manager/manager_navigation/navigation/config/manager_navigation_navigation.url_config';
import type { ManagerNavigationNotificationsPopoverProps } from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';
import { displayValue } from '@/lib/display_value';
import { Bell, ChevronRight, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

export function ManagerNavigationNotificationsPopover({
  menuRef,
  isOpen,
  notifications,
  unreadCount,
  isMarkingAllRead = false,
  onToggleOpen,
  onClose,
  onMarkAllAsRead,
  onMarkAsRead,
}: ManagerNavigationNotificationsPopoverProps) {
  const tManagerUi = useTranslations('manager.manager_navigation.ui');
  const bellLabel =
    unreadCount > 0
      ? tManagerUi('notifications_unread_count', { count: unreadCount })
      : tManagerUi('notifications');

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        className="mgr-bell-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label={bellLabel}
        title={bellLabel}
        data-testid="manager-bell-btn"
      >
        <Bell size={18} strokeWidth={2} aria-hidden="true" />
        {unreadCount > 0 && <span className="mgr-bell-dot" aria-hidden="true" />}
      </button>

      {isOpen && (
        <div
          className="mgr-notifications-dropdown"
          role="region"
          aria-label={tManagerUi('notifications_dropdown_label')}
          data-testid="manager-notifications-dropdown"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-primary-subtle">
            <div className="flex items-center gap-2">
              <span className="font-bold text-caption uppercase tracking-wider text-text-primary">
                {tManagerUi('notifications')}
              </span>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-primary-subtle border border-border px-2 py-0.5 text-badge font-semibold text-primary-text">
                  {tManagerUi('notifications_new_count', { count: unreadCount })}
                </span>
              ) : (
                <span className="rounded-full bg-card border border-border px-2 py-0.5 text-badge font-medium text-text-secondary">
                  {tManagerUi('notifications_all_caught_up')}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={isMarkingAllRead}
                onClick={onMarkAllAsRead}
                className="inline-flex items-center gap-1 min-w-24 justify-end text-badge font-medium text-primary-text hover:opacity-80 motion-safe:transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
              >
                {isMarkingAllRead && <Loader2 size={14} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
                <span>{tManagerUi('notifications_mark_all_read')}</span>
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-border">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-caption text-text-secondary" role="status">
                {tManagerUi('notifications_empty')}
              </div>
            ) : (
              notifications.map((item) => {
                const dotColor = item.read
                  ? 'bg-text-disabled'
                  : item.priority === 'high'
                    ? 'bg-danger shadow-sm'
                    : 'bg-primary shadow-sm';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onMarkAsRead(item.id)}
                    className={`w-full p-3.5 hover:bg-surface-hover motion-safe:transition-colors cursor-pointer flex gap-3 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                      !item.read ? 'bg-primary-subtle' : ''
                    }`}
                  >
                    <div className="mt-1 shrink-0">
                      <span className={`inline-block h-2 w-2 rounded-full ${dotColor}`} aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <p className={`text-caption font-semibold truncate ${!item.read ? 'text-text-primary' : 'text-text-secondary'}`}>
                          {displayValue(item.title)}
                        </p>
                        <span className="text-badge text-text-secondary shrink-0 font-mono">
                          {displayValue(item.time)}
                        </span>
                      </div>
                      <p className="text-badge text-text-secondary line-clamp-2 leading-relaxed">
                        {displayValue(item.description)}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="text-badge px-1.5 py-0.5 rounded bg-card text-text-secondary border border-border font-medium">
                          {displayValue(item.branch)}
                        </span>
                        <span className="text-badge text-primary-text font-medium">
                          {displayValue(item.category)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="p-2 border-t border-border bg-primary-subtle">
            <Link
              href={MANAGER_NAVIGATION_NAVIGATION_ROUTES.NOTIFICATIONS}
              onClick={onClose}
              data-testid="manager-notifications-view-all"
              className="flex items-center justify-center gap-1.5 w-full py-2 text-caption font-semibold text-primary-text hover:bg-surface-hover rounded-xl motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <span>{tManagerUi('notifications_view_all')}</span>
              <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
