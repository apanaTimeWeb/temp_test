'use client';
// RESPONSIBILITY: Localized table column definitions for WhatsApp logs with masked phones and 44px controls.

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

const TYPE_KEY_MAP: Record<WaLog['type'], string> = {
  welcome: 'welcome',
  fee_reminder: 'fee_reminder',
  receipt: 'receipt',
  notice: 'notice',
  renewal: 'renewal',
};

const STATUS_KEY_MAP: Record<WaLog['status'], string> = {
  Delivered: 'delivered',
  Sent: 'sent',
  Pending: 'pending',
  Failed: 'failed',
};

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
      cellRenderer: (p: NativeCellParams) => (
        <div className="flex items-center gap-1.5 text-xs text-text-secondary font-mono">
          <Clock size={12} className="opacity-70 shrink-0" aria-hidden="true" />
          <span>{displayValue(p.value)}</span>
        </div>
      ),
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
        const isApi = row.channelType?.toUpperCase().includes('API') || row.type === 'receipt' || row.type === 'welcome';
        return (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border whitespace-nowrap ${
              isApi
                ? 'bg-surface text-text-primary border-border-focus'
                : 'bg-success-bg text-success-text border-success'
            }`}
          >
            {isApi ? <Server size={11} aria-hidden="true" /> : <MessageCircle size={11} aria-hidden="true" />}
            <span>{isApi ? tManagerUi('dispatch_server_api') : tManagerUi('dispatch_whatsapp_web')}</span>
          </span>
        );
      },
    },
    {
      field: 'type',
      headerName: tManagerUi('type'),
      cellRenderer: (p: NativeCellParams) => {
        const val = String(p.value ?? '') as WaLog['type'];
        return (
          <span className="text-xs font-semibold text-text-primary">
            {TYPE_KEY_MAP[val] ? tManagerUi(TYPE_KEY_MAP[val]) : displayValue(p.value)}
          </span>
        );
      },
    },
    {
      field: 'status',
      headerName: tManagerUi('status'),
      cellRenderer: (p: NativeCellParams) => {
        const val = String(p.value ?? '') as WaLog['status'];
        const isDelivered = val === 'Delivered';
        const isSent = val === 'Sent';
        const isFailed = val === 'Failed';
        return (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${
              isDelivered
                ? 'bg-success-bg text-success-text border-success'
                : isSent
                  ? 'bg-info-bg text-info-text border-info'
                  : isFailed
                    ? 'bg-danger-bg text-danger-text border-danger'
                    : 'bg-warning-bg text-warning-text border-warning'
            }`}
          >
            {isDelivered ? (
              <CheckCheck size={11} aria-hidden="true" />
            ) : isSent ? (
              <Send size={10} aria-hidden="true" />
            ) : (
              <AlertCircle size={11} aria-hidden="true" />
            )}
            <span>{STATUS_KEY_MAP[val] ? tManagerUi(STATUS_KEY_MAP[val]) : displayValue(val)}</span>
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
        return (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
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
                disabled={isResending}
                onClick={() => onResendLog(log)}
                className="inline-flex min-h-11 items-center gap-1.5 px-3 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer disabled:opacity-50"
                title={tManagerUi('resend_title')}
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
