'use client';
// RESPONSIBILITY: Localized table column definitions for WhatsApp logs with real dispatch mode, READ status, masked phones, and FAILED-only resend.

import type {
  NativeCellParams,
  WaLog,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/types/ManagerCommunicationWhatsappLogsComponentTypes';
import { maskManagerWhatsappLogsPhone } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/utils/ManagerCommunicationWhatsappLogsUtilities';
import { displayValue } from '@/lib/display_value';
import { AlertCircle, CheckCheck, Clock, Eye, MessageCircle, RotateCcw, Send, Server } from 'lucide-react';

export interface BuildLogColumnsParams {
  tManagerUi: (k: string) => string;
  onViewLog: (log: WaLog) => void;
  onResendLog?: (log: WaLog) => void;
  isResending?: boolean;
}

export const WA_LOG_TYPE_KEY_MAP: Readonly<Record<string, string>> = {
  welcome: 'welcome',
  fee_reminder: 'fee_reminder',
  receipt: 'receipt',
  notice: 'notice',
  renewal: 'renewal',
  test_template: 'test_template',
  absentee: 'absentee',
  ptp: 'ptp',
};

export const WA_LOG_STATUS_KEY_MAP: Readonly<Record<WaLog['status'], string>> = {
  Read: 'status_read',
  Delivered: 'delivered',
  Sent: 'sent',
  Pending: 'pending',
  Failed: 'failed',
};

export function formatWaLogTypeLabel(type: string, tManagerUi: (k: string) => string): string {
  const key = WA_LOG_TYPE_KEY_MAP[type.trim().toLowerCase()];
  return key ? tManagerUi(key) : displayValue(type);
}

export function formatWaLogStatusLabel(status: WaLog['status'], tManagerUi: (k: string) => string): string {
  const key = WA_LOG_STATUS_KEY_MAP[status];
  return key ? tManagerUi(key) : displayValue(status);
}

export function resolveWaLogChannelKind(channelType?: string): 'api' | 'web' | 'unknown' {
  const upper = (channelType ?? '').trim().toUpperCase();
  if (upper.includes('API')) return 'api';
  if (upper.includes('WEB') || upper.includes('MANUAL')) return 'web';
  return 'unknown';
}

export function buildLogColumns({
  tManagerUi,
  onViewLog,
  onResendLog,
  isResending = false,
}: BuildLogColumnsParams) {
  return [
    {
      field: 'dateTime',
      headerName: tManagerUi('date_time'),
      cellRenderer: (p: NativeCellParams) => {
        const raw = typeof p.value === 'string' ? p.value.trim() : '';
        const formatted = raw.replace(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}).*$/, '$1 $2');
        return (
          <div className="flex items-center gap-1.5 text-xs text-text-secondary font-mono whitespace-nowrap">
            <Clock size={12} className="opacity-70 shrink-0" aria-hidden="true" />
            <span>{displayValue(formatted)}</span>
          </div>
        );
      },
    },
    {
      field: 'student',
      headerName: tManagerUi('student'),
      cellRenderer: (p: NativeCellParams) => (
        <span className="text-xs font-bold text-text-primary truncate">{displayValue(p.value)}</span>
      ),
    },
    {
      field: 'phone',
      headerName: tManagerUi('phone'),
      cellRenderer: (p: NativeCellParams) => (
        <span className="text-xs font-mono text-text-secondary">
          {maskManagerWhatsappLogsPhone(String(p.value ?? ''))}
        </span>
      ),
    },
    {
      field: 'channelType',
      headerName: tManagerUi('dispatch_mode_header'),
      cellRenderer: (p: NativeCellParams) => {
        const row = p.data as WaLog;
        const kind = resolveWaLogChannelKind(row.channelType);
        const cls =
          kind === 'api'
            ? 'bg-surface text-text-primary border-border-focus'
            : kind === 'web'
              ? 'bg-success-bg text-success-text border-success'
              : 'bg-surface text-text-secondary border-border';
        const label =
          kind === 'api'
            ? tManagerUi('dispatch_server_api')
            : kind === 'web'
              ? tManagerUi('dispatch_whatsapp_web')
              : tManagerUi('unknown_mode');
        return (
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border whitespace-nowrap ${cls}`}>
            {kind === 'api' ? <Server size={11} aria-hidden="true" /> : <MessageCircle size={11} aria-hidden="true" />}
            <span>{label}</span>
          </span>
        );
      },
    },
    {
      field: 'type',
      headerName: tManagerUi('type'),
      cellRenderer: (p: NativeCellParams) => (
        <span className="text-xs font-semibold text-text-primary">
          {formatWaLogTypeLabel(String(p.value ?? ''), tManagerUi)}
        </span>
      ),
    },
    {
      field: 'status',
      headerName: tManagerUi('status'),
      cellRenderer: (p: NativeCellParams) => {
        const val = String(p.value ?? '') as WaLog['status'];
        const cls =
          val === 'Read'
            ? 'bg-info-bg text-info-text border-info'
            : val === 'Delivered'
              ? 'bg-success-bg text-success-text border-success'
              : val === 'Sent'
                ? 'bg-surface text-text-primary border-border-focus'
                : val === 'Failed'
                  ? 'bg-danger-bg text-danger-text border-danger'
                  : 'bg-warning-bg text-warning-text border-warning';
        return (
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${cls}`}>
            {val === 'Read' || val === 'Delivered' ? (
              <CheckCheck size={11} aria-hidden="true" />
            ) : val === 'Sent' ? (
              <Send size={10} aria-hidden="true" />
            ) : (
              <AlertCircle size={11} aria-hidden="true" />
            )}
            <span>{formatWaLogStatusLabel(val, tManagerUi)}</span>
          </span>
        );
      },
    },
    {
      field: 'actions',
      headerName: tManagerUi('actions'),
      sortable: false,
      cellRenderer: (p: NativeCellParams) => {
        const log = p.data as WaLog;
        const isManualWeb = resolveWaLogChannelKind(log.channelType) === 'web';
        const canResend = log.status === 'Failed' && !isManualWeb;
        return (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid={`manager_whatsapp_logs-view-btn-${log.id}`}
              onClick={() => onViewLog(log)}
              className="inline-flex min-h-11 items-center gap-1.5 px-3 text-xs font-semibold rounded-lg border border-border-focus bg-surface text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
              title={tManagerUi('view_details_title')}
            >
              <Eye size={13} aria-hidden="true" />
              <span>{tManagerUi('view')}</span>
            </button>
            {onResendLog && (
              <button
                type="button"
                data-testid={`manager_whatsapp_logs-resend-btn-${log.id}`}
                disabled={isResending || !canResend}
                onClick={() => onResendLog(log)}
                className="inline-flex min-h-11 items-center gap-1.5 px-3 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                title={isManualWeb ? tManagerUi('resend_manual_web_blocked_tooltip') : tManagerUi('resend_title')}
              >
                <RotateCcw size={12} aria-hidden="true" />
                <span>{tManagerUi('resend_btn')}</span>
              </button>
            )}
          </div>
        );
      },
    },
  ];
}
