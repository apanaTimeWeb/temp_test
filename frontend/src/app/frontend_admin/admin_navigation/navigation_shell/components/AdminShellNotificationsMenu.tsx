'use client';

// RESPONSIBILITY: AdminShellNotificationsMenu component owned by application_infrastructure_components.

import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';
import { AlertTriangle, Bell, ChevronRight, Loader2, RefreshCw } from 'lucide-react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import type { RefObject } from 'react';

function formatBellTimestamp(raw: string, locale: string): string {
  if (!raw || !/^\d{4}-\d{2}-\d{2}T/.test(raw)) return raw || '—';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  try {
    return new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(parsed);
  } catch {
    return raw;
  }
}

export interface AdminShellHeaderNotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  category: string;
  priority: 'high' | 'medium' | 'info';
  read: boolean;
  branch: string;
  actionLink?: string;
}

interface AdminShellNotificationsMenuLabels {
  title: string;
  dropdownLabel: string;
  unreadAriaLabel: string;
  newBadgeSuffix: string;
  allCaughtUp: string;
  markAllRead: string;
  viewAll: string;
  emptyState: string;
  retryLabel: string;
}

interface AdminShellNotificationsMenuProps {
  menuRef: RefObject<HTMLDivElement>;
  triggerRef?: RefObject<HTMLButtonElement>;
  isOpen: boolean;
  notifications: AdminShellHeaderNotificationItem[];
  unreadCount: number;
  errorMessage?: string;
  onRetry?: () => void;
  isMarkingAll?: boolean;
  pendingIds?: ReadonlySet<string>;
  labels?: Partial<AdminShellNotificationsMenuLabels>;
  onToggleOpen: () => void;
  onClose: () => void;
  onMarkAllRead: () => void;
  onMarkAsRead: (id: string) => void;
}

export function AdminShellNotificationsMenu({
  menuRef,
  triggerRef,
  isOpen,
  notifications,
  unreadCount,
  errorMessage,
  onRetry,
  isMarkingAll = false,
  pendingIds,
  labels,
  onToggleOpen,
  onClose,
  onMarkAllRead,
  onMarkAsRead,
}: AdminShellNotificationsMenuProps) {
  const locale = useLocale();
  const titleLabel = labels?.title ?? 'Notifications';
  const dropdownLabel = labels?.dropdownLabel ?? 'Notifications Dropdown';
  const ariaLabel =
    labels?.unreadAriaLabel ??
    (unreadCount > 0 ? `${unreadCount} unread notifications` : titleLabel);
  const newBadgeSuffix = labels?.newBadgeSuffix ?? 'New';
  const allCaughtUpLabel = labels?.allCaughtUp ?? 'All caught up';
  const markAllReadLabel = labels?.markAllRead ?? 'Mark all read';
  const viewAllLabel = labels?.viewAll ?? 'View All in Notification Center';
  const emptyStateLabel = labels?.emptyState ?? 'No notifications yet';
  const retryLabel = labels?.retryLabel ?? 'Retry';

  return (
    <div ref={menuRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        data-testid="admin_header-AdminShellHeader-control-002"
        className="admin-bell-btn min-h-11 min-w-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label={ariaLabel}
        title={ariaLabel}
      >
        <Bell size={18} strokeWidth={2} aria-hidden="true" />
        {unreadCount > 0 && <span className="admin-bell-dot" aria-hidden="true" />}
      </button>

      {isOpen && (
        <div
          className="admin-notifications-dropdown"
          role="region"
          aria-label={dropdownLabel}
          data-testid="admin-notifications-dropdown"
        >
          <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-text-primary">
                {titleLabel}
              </span>
              {unreadCount > 0 ? (
                <span className="rounded-full border border-border-focus bg-primary-subtle px-2 py-0.5 text-xs font-semibold text-primary-text">
                  {unreadCount} {newBadgeSuffix}
                </span>
              ) : (
                <span className="rounded-full border border-border bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-secondary">
                  {allCaughtUpLabel}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={isMarkingAll}
                onClick={onMarkAllRead}
                className="inline-flex min-h-11 items-center gap-1 px-2 text-xs font-medium text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors"
              >
                {isMarkingAll && <Loader2 size={12} className="motion-safe:animate-spin" aria-hidden="true" />}
                <span>{markAllReadLabel}</span>
              </button>
            )}
          </div>

          <div className="max-h-72 divide-y divide-border overflow-y-auto">
            {errorMessage ? (
              <div className="flex flex-col items-center gap-2 px-4 py-6 text-center text-xs text-danger-text" role="alert" data-testid="admin-notifications-error">
                <AlertTriangle size={16} aria-hidden="true" />
                <span>{errorMessage}</span>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer"
                  >
                    <RefreshCw size={12} aria-hidden="true" />
                    <span>{retryLabel}</span>
                  </button>
                )}
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-text-secondary" data-testid="admin-notifications-empty">
                {emptyStateLabel}
              </div>
            ) : (
              notifications.map((item) => {
                const isItemPending = Boolean(pendingIds?.has(item.id));
                return (
              <button
                key={item.id}
                type="button"
                disabled={item.read || isItemPending}
                onClick={() => {
                  if (!item.read && !isItemPending) onMarkAsRead(item.id);
                }}
                className={`flex min-h-11 w-full cursor-pointer gap-3 p-3.5 text-left hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus disabled:cursor-default disabled:hover:bg-transparent motion-safe:transition-colors ${
                  !item.read ? 'bg-surface-highlight' : ''
                }`}
              >
                <div className="mt-1 shrink-0">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      !item.read
                        ? item.priority === 'high'
                          ? 'bg-danger'
                          : 'bg-primary'
                        : 'bg-text-disabled'
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 flex items-center justify-between gap-1">
                    <p className={`truncate text-xs font-semibold ${!item.read ? 'text-text-primary' : 'text-text-secondary'}`}>
                      {item.title}
                    </p>
                    <span className="shrink-0 font-mono text-xs text-text-secondary">
                      {formatBellTimestamp(item.time, locale)}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs leading-relaxed text-text-secondary">
                    {item.description}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="rounded border border-border bg-card px-1.5 py-0.5 text-xs font-medium text-text-secondary">
                      {item.branch}
                    </span>
                    <span className="text-xs font-medium text-primary-text">
                      {item.category}
                    </span>
                  </div>
                </div>
              </button>
                );
              })
            )}
          </div>

          <div className="border-t border-border bg-card p-2">
            <Link
              href={ADMIN_ROUTES.COMMUNICATION_NOTIFICATION_CENTER}
              onClick={onClose}
              data-testid="admin-notifications-view-all"
              className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-primary-text hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors"
            >
              <span>{viewAllLabel}</span>
              <ChevronRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
