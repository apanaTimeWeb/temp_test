'use client';

import type {
  NativeCellParams,
  NativeColumn,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_table_parts/ManagerCommunicationNotificationCenterNativeTable';
import type { ManagerCommunicationNotificationCenterNotificationHistoryRow } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { AlertCircle, CheckCheck, Clock, Eye, Mail, MessageSquare, RotateCcw, Smartphone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';

export function useNotificationHistoryColumns({
  onInspectRow,
  onResend,
}: {
  onInspectRow: (row: ManagerCommunicationNotificationCenterNotificationHistoryRow) => void;
  onResend: (row: ManagerCommunicationNotificationCenterNotificationHistoryRow, e?: React.MouseEvent) => void;
}): NativeColumn[] {
  const tManagerUi = useTranslations('manager.manager_notification_center.ui');

  return useMemo(() => {
    const typeLabels: Record<string, string> = {
      'Due reminder': tManagerUi('due_reminder'),
      'Overdue reminder': tManagerUi('overdue_reminder'),
      'Reservation ready': tManagerUi('reservation_ready'),
      'Membership expiry reminder': tManagerUi('membership_expiry_reminder'),
      'Manual member notification': tManagerUi('manual_member_notification'),
      Announcement: tManagerUi('tab_announcements'),
    };

    return [
      {
        field: 'recipient',
        headerName: tManagerUi('recipient'),
        flex: 2,
        minWidth: 160,
        cellRenderer: (p: NativeCellParams) => {
          const name = String(p.value ?? '—');
          return (
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-primary-subtle text-text-primary font-bold text-xs flex items-center justify-center border border-border shrink-0">
                {name.charAt(0).toUpperCase()}
              </div>
              <span className="text-xs sm:text-sm font-bold text-text-primary truncate">{name}</span>
            </div>
          );
        },
      },
      {
        field: 'type',
        headerName: tManagerUi('message_type'),
        flex: 1.8,
        minWidth: 150,
        cellRenderer: (p: NativeCellParams) => (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface-highlight border border-border text-text-secondary">
            {typeLabels[String(p.value)] ?? p.value}
          </span>
        ),
      },
      {
        field: 'channel',
        headerName: tManagerUi('channel'),
        width: 125,
        cellRenderer: (p: NativeCellParams) => {
          if (p.value === 'Email') {
            return (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-info-bg text-info border border-info">
                <Mail size={12} aria-hidden="true" />
                <span>{tManagerUi('email')}</span>
              </span>
            );
          }
          if (p.value === 'SMS') {
            return (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning border border-warning">
                <MessageSquare size={12} aria-hidden="true" />
                <span>{tManagerUi('sms')}</span>
              </span>
            );
          }
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success border border-success">
              <Smartphone size={12} aria-hidden="true" />
              <span>{tManagerUi('whatsapp')}</span>
            </span>
          );
        },
      },
      {
        field: 'date',
        headerName: tManagerUi('date'),
        width: 150,
        cellRenderer: (p: NativeCellParams) => (
          <div className="flex items-center gap-1.5 text-xs text-text-secondary font-mono">
            <Clock size={12} className="opacity-70 shrink-0" />
            <span>{String(p.value ?? '—')}</span>
          </div>
        ),
      },
      {
        field: 'status',
        headerName: tManagerUi('status'),
        width: 120,
        cellRenderer: (p: NativeCellParams) =>
          p.value === 'Delivered' ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success border border-success">
              <CheckCheck size={12} />
              <span>Delivered</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger border border-danger">
              <AlertCircle size={12} />
              <span>Failed</span>
            </span>
          ),
      },
      {
        field: 'actions' as keyof ManagerCommunicationNotificationCenterNotificationHistoryRow,
        headerName: 'Actions',
        width: 130,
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
                className="p-1.5 rounded-lg border border-border bg-card text-text-secondary hover:text-text-primary hover:border-border-focus hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
                title="View notification details"
                aria-label="View details"
              >
                <Eye size={13} />
              </button>
              <button
                type="button"
                onClick={(e) => onResend(row, e)}
                className="p-1.5 rounded-lg border border-border bg-card text-text-secondary hover:text-text-primary hover:border-primary hover:bg-primary-soft motion-safe:transition-colors cursor-pointer"
                title="Resend this message"
                aria-label="Resend notification"
              >
                <RotateCcw size={13} />
              </button>
            </div>
          );
        },
      },
    ];
  }, [onInspectRow, onResend, tManagerUi]);
}
