'use client';
// RESPONSIBILITY: Localized table column definitions for notification history rows with semantic badges and 44px actions.

import type {
  ManagerCommunicationNotificationCenterNotificationHistoryRow,
  NativeCellParams,
  NativeColumn,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { displayValue } from '@/lib/display_value';
import { AlertCircle, Bell, CheckCheck, Clock, Eye, Mail, MessageSquare, RotateCcw, Smartphone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type React from 'react';
import { useMemo } from 'react';

export function useNotificationHistoryColumns({
  onInspectRow,
  onResend,
}: {
  onInspectRow: (row: ManagerCommunicationNotificationCenterNotificationHistoryRow) => void;
  onResend: (row: ManagerCommunicationNotificationCenterNotificationHistoryRow, e?: React.MouseEvent) => void;
}): NativeColumn[] {
  const tUi = useTranslations('manager.manager_notification_center.ui');

  return useMemo(() => {
    const typeLabels: Record<string, string> = {
      'Due reminder': tUi('due_reminder'),
      'Overdue reminder': tUi('overdue_reminder'),
      'Reservation ready': tUi('reservation_ready'),
      'Membership expiry reminder': tUi('membership_expiry_reminder'),
      'Manual member notification': tUi('manual_member_notification'),
      Announcement: tUi('tab_announcements'),
    };

    return [
      {
        field: 'recipient',
        headerName: tUi('recipient'),
        cellRenderer: (p: NativeCellParams) => {
          const name = displayValue(p.value);
          return (
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-surface text-text-primary font-bold text-xs flex items-center justify-center border border-border shrink-0">
                {name.charAt(0).toUpperCase()}
              </div>
              <span className="text-xs sm:text-sm font-bold text-text-primary truncate">{name}</span>
            </div>
          );
        },
      },
      {
        field: 'type',
        headerName: tUi('message_type'),
        cellRenderer: (p: NativeCellParams) => (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface border border-border text-text-secondary">
            {typeLabels[String(p.value)] ?? displayValue(p.value)}
          </span>
        ),
      },
      {
        field: 'channel',
        headerName: tUi('channel'),
        cellRenderer: (p: NativeCellParams) => {
          if (p.value === 'Email') {
            return (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-info-bg text-info-text border border-info">
                <Mail size={12} aria-hidden="true" />
                <span>{tUi('email')}</span>
              </span>
            );
          }
          if (p.value === 'SMS') {
            return (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning">
                <MessageSquare size={12} aria-hidden="true" />
                <span>{tUi('sms')}</span>
              </span>
            );
          }
          if (p.value === 'WhatsApp') {
            return (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
                <Smartphone size={12} aria-hidden="true" />
                <span>{tUi('whatsapp')}</span>
              </span>
            );
          }
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface text-text-secondary border border-border">
              <Bell size={12} aria-hidden="true" />
              <span>{tUi('in_app_channel')}</span>
            </span>
          );
        },
      },
      {
        field: 'date',
        headerName: tUi('date'),
        cellRenderer: (p: NativeCellParams) => (
          <div className="flex items-center gap-1.5 text-xs text-text-secondary font-mono">
            <Clock size={12} className="opacity-70 shrink-0" aria-hidden="true" />
            <span>{displayValue(p.value)}</span>
          </div>
        ),
      },
      {
        field: 'status',
        headerName: tUi('status'),
        cellRenderer: (p: NativeCellParams) => {
          if (p.value === 'Delivered') {
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
                <CheckCheck size={12} aria-hidden="true" />
                <span>{tUi('delivered')}</span>
              </span>
            );
          }
          if (p.value === 'Queued') {
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning">
                <Clock size={12} aria-hidden="true" />
                <span>{tUi('status_queued')}</span>
              </span>
            );
          }
          if (p.value === 'Not Configured') {
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface text-text-secondary border border-border">
                <AlertCircle size={12} aria-hidden="true" />
                <span>{tUi('status_not_configured')}</span>
              </span>
            );
          }
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-danger">
              <AlertCircle size={12} aria-hidden="true" />
              <span>{tUi('failed')}</span>
            </span>
          );
        },
      },
      {
        field: 'actions',
        headerName: tUi('actions'),
        sortable: false,
        cellRenderer: (p: NativeCellParams) => {
          const row = p.data as ManagerCommunicationNotificationCenterNotificationHistoryRow;
          return (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInspectRow(row);
                }}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-text-primary hover:border-border-focus hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
                title={tUi('view_details_title')}
                aria-label={tUi('view_details_aria')}
              >
                <Eye size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(e) => onResend(row, e)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-text-primary hover:border-border-focus hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
                title={tUi('resend_title')}
                aria-label={tUi('resend_aria')}
              >
                <RotateCcw size={15} aria-hidden="true" />
              </button>
            </div>
          );
        },
      },
    ];
  }, [onInspectRow, onResend, tUi]);
}
