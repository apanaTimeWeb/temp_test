'use client';
// RESPONSIBILITY: Render the manager header notifications popover with keyboard-accessible items, empty state, and mark-read actions.

import { MANAGER_NAVIGATION_NAVIGATION_ROUTES } from '@/app/frontend_manager/manager_navigation/navigation/config/manager_navigation_navigation.url_config';
import type { ManagerNavigationNotificationsPopoverProps } from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';
import { displayValue } from '@/lib/display_value';
import { format, isValid, parseISO } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';
import { Bell, ChevronRight, Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

function formatNotificationTime(raw: string, locale: string): string {
  if (!raw || !/^\d{4}-\d{2}-\d{2}T/.test(raw)) {
    return displayValue(raw);
  }
  const parsed = parseISO(raw);
  if (!isValid(parsed)) {
    return displayValue(raw);
  }
  return format(parsed, 'dd MMM, HH:mm', { locale: locale === 'hi' ? hi : enUS });
}

export function ManagerNavigationNotificationsPopover({
  menuRef,
  isOpen,
  notifications,
  unreadCount,
  isPending = false,
  isError = false,
  isMarkingAllRead = false,
  onToggleOpen,
  onClose,
  onMarkAllAsRead,
  onMarkAsRead,
  onRetry,
}: ManagerNavigationNotificationsPopoverProps) {
  const tManagerUi = useTranslations('manager.manager_navigation.ui');
  const tErrors = useTranslations('manager.manager_navigation.errors');
  const activeLocale = useLocale();
  const bellLabel =
    unreadCount > 0
      ? tManagerUi('notifications_unread_count', { count: unreadCount })
      : tManagerUi('notifications');

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)'),
    );
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        className="mgr-bell-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls={isOpen ? 'manager-notifications-menu' : undefined}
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
                {isMarkingAllRead && (
                  <Loader2
                    size={18}
                    strokeWidth={2}
                    className="motion-safe:animate-spin motion-reduce:hidden"
                    aria-hidden="true"
                  />
                )}
                <span>{tManagerUi('notifications_mark_all_read')}</span>
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-border">
            {isPending ? (
              <div
                className="flex flex-col items-center justify-center gap-2 p-6 text-center text-caption text-text-secondary"
                role="status"
                aria-busy="true"
                data-testid="manager-notifications-loading"
              >
                <Loader2
                  size={18}
                  strokeWidth={2}
                  className="motion-safe:animate-spin motion-reduce:hidden text-primary-text"
                  aria-hidden="true"
                />
                <span>{tManagerUi('notifications_loading')}</span>
              </div>
            ) : isError ? (
              <div
                className="flex flex-col items-center justify-center gap-3 p-6 text-center"
                role="alert"
                data-testid="manager-notifications-error"
              >
                <p className="text-caption text-danger-text">{tManagerUi('notifications_error')}</p>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    data-testid="manager-notifications-retry"
                    className="min-h-11 rounded-md border border-border bg-card px-3 py-1.5 text-caption font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    {tErrors('RETRY')}
                  </button>
                )}
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-6 text-center text-caption text-text-secondary" role="status">
                {tManagerUi('notifications_empty')}
              </div>
            ) : (
              <div
                id="manager-notifications-menu"
                role="menu"
                aria-label={tManagerUi('notifications_dropdown_label')}
                onKeyDown={handleMenuKeyDown}
                className="divide-y divide-border"
              >
                {notifications.map((item) => {
                  const dotColor = item.read
                    ? 'bg-text-disabled'
                    : item.priority === 'high'
                      ? 'bg-danger shadow-sm'
                      : 'bg-primary shadow-sm';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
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
                            {formatNotificationTime(item.time, activeLocale)}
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
                })}
              </div>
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
