'use client';

import {
  ADMIN_COMMUNICATION_WHATSAPP_LOG_STATUS_LABEL,
  ADMIN_COMMUNICATION_WHATSAPP_LOG_TYPE_LABEL,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/constants/admin_communication_whatsapp_logs.constants';
import type { AdminCommunicationWhatsappLog, AdminCommunicationWhatsappLogStatus } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/types/AdminCommunicationWhatsappLogsTypes';
import { maskWhatsappPhone } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/utils/adminCommunicationWhatsappLogsExports';
import type { DataGridCellParams, DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { AlertCircle, Clock, Eye, MessageSquare, RotateCcw, Server, Smartphone } from 'lucide-react';

const WHATSAPP_TYPE_ICONS: Record<string, string> = {
  welcome: '👋',
  fee_reminder: '💰',
  receipt: '🧾',
  notice: '📢',
  renewal: '🔁',
};

const TYPE_CONFIG: Record<string, { bg: string; text: string; border: string }> = {
  welcome: { bg: 'bg-success-bg', text: 'text-success-text', border: 'border-success' },
  fee_reminder: { bg: 'bg-warning-bg', text: 'text-warning-text', border: 'border-warning' },
  receipt: { bg: 'bg-purple-bg', text: 'text-purple-text', border: 'border-purple-text' },
  notice: { bg: 'bg-info-bg', text: 'text-info-text', border: 'border-info' },
  renewal: { bg: 'bg-info-bg', text: 'text-primary-text', border: 'border-primary' },
};

const STATUS_CONFIG: Record<
  AdminCommunicationWhatsappLogStatus,
  { bg: string; text: string; border: string; dot: string; icon: string }
> = {
  Read: { bg: 'bg-success-bg', text: 'text-success-text', border: 'border-success', dot: 'bg-success shadow-sm', icon: '✓✓' },
  Delivered: { bg: 'bg-success-bg', text: 'text-success-text', border: 'border-success', dot: 'bg-success shadow-sm', icon: '✓✓' },
  Sent: { bg: 'bg-info-bg', text: 'text-info-text', border: 'border-info', dot: 'bg-info shadow-sm', icon: '✓' },
  Pending: { bg: 'bg-warning-bg', text: 'text-warning-text', border: 'border-warning', dot: 'bg-warning motion-safe:animate-pulse', icon: '⏱' },
  Failed: { bg: 'bg-danger-bg', text: 'text-danger-text', border: 'border-danger', dot: 'bg-danger shadow-sm', icon: '✕' },
  Unknown: { bg: 'bg-surface', text: 'text-text-secondary', border: 'border-border', dot: 'bg-text-secondary', icon: '?' },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return 'W';
  const last = parts[parts.length - 1];
  if (parts.length === 1 || !last) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function getSnippet(message: string): string {
  if (!message) return '';
  const lines = message.split('\n').filter((l) => l.trim().length > 0);
  return (lines[0] || '').replace(/\*/g, '').trim();
}

export function buildAdminCommunicationWhatsappLogColumns(
  t: (key: string, values?: Record<string, string | number | Date>) => string,
  onView: (log: AdminCommunicationWhatsappLog) => void,
  onRetry: (id: string) => void
): readonly DataGridColumn<AdminCommunicationWhatsappLog>[] {
  return [
    {
      field: 'dateTime',
      headerName: t('WHATSAPP_COLUMN_DATETIME'),
      width: 165,
      sortable: true,
      cellRenderer: (p: DataGridCellParams<AdminCommunicationWhatsappLog>) => {
        const parts = String(p.value ?? '').split(' ');
        return (
          <div className="flex h-full items-center">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-surface border border-border flex items-center justify-center text-text-secondary shrink-0">
                <Clock size={13} />
              </div>
              <div className="leading-tight">
                <span className="font-semibold text-xs text-text-primary block">{parts[0] || ''}</span>
                <span className="font-mono text-xs text-text-secondary block">{parts.slice(1).join(' ')}</span>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      field: 'student',
      headerName: t('WHATSAPP_COLUMN_STUDENT'),
      width: 200,
      sortable: true,
      cellRenderer: (p: DataGridCellParams<AdminCommunicationWhatsappLog>) => {
        const initials = getInitials(String(p.value ?? ''));
        return (
          <div className="flex h-full items-center">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-full bg-success-bg border border-success flex items-center justify-center text-success-text font-bold text-xs shrink-0 shadow-inner">
                {initials}
              </div>
              <div className="min-w-0">
                <span className="font-bold text-xs text-text-primary truncate block">{p.data.student}</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="font-mono text-xs text-success-text font-medium">{maskWhatsappPhone(p.data.phone)}</span>
                  {p.data.branch && (
                    <span className="text-xs bg-surface border border-border px-1.5 py-0.5 rounded text-text-secondary truncate max-w-24">
                      {p.data.branch}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      field: 'type',
      headerName: t('WHATSAPP_COLUMN_TYPE'),
      width: 135,
      sortable: true,
      cellRenderer: (p: DataGridCellParams<AdminCommunicationWhatsappLog>) => {
        const typeKey = String(p.value ?? 'welcome');
        const icon = WHATSAPP_TYPE_ICONS[typeKey] || '📱';
        const conf = TYPE_CONFIG[typeKey] || { bg: 'bg-surface', text: 'text-text-secondary', border: 'border-border' };
        return (
          <div className="flex h-full items-center">
            <span
              data-testid={`admin_communication-whatsapp-type-${p.data.id}`}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap shadow-card ${conf.bg} ${conf.text} ${conf.border}`}
            >
              <span>{icon}</span>
              <span>{t(ADMIN_COMMUNICATION_WHATSAPP_LOG_TYPE_LABEL[typeKey] ?? 'WHATSAPP_TYPE_UNKNOWN')}</span>
            </span>
          </div>
        );
      },
    },
    {
      field: 'dispatchMode',
      headerName: t('WHATSAPP_DISPATCH_MODE_COL'),
      width: 160,
      sortable: true,
      cellRenderer: (p: DataGridCellParams<AdminCommunicationWhatsappLog>) => {
        const isAutoApi = p.data.dispatchMode === 'auto_api_single';
        return (
          <div className="flex h-full items-center">
            {isAutoApi ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-info bg-info-bg px-2 py-0.5 text-xs font-semibold text-info-text">
                <Server size={11} className="text-info-text" aria-hidden="true" />
                {t('WHATSAPP_DISPATCH_MODE_AUTO_TAG')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-success bg-success-bg px-2 py-0.5 text-xs font-semibold text-success-text">
                <Smartphone size={11} className="text-success-text" aria-hidden="true" />
                {t('WHATSAPP_DISPATCH_MODE_MANUAL_TAG')}
              </span>
            )}
          </div>
        );
      },
    },
    {
      field: 'message',
      headerName: t('WHATSAPP_COLUMN_MESSAGE'),
      flex: 1,
      minWidth: 200,
      sortable: false,
      cellRenderer: (p: DataGridCellParams<AdminCommunicationWhatsappLog>) => {
        const snippet = getSnippet(String(p.value ?? ''));
        return (
          <div className="flex h-full items-center min-w-0 pe-2">
            <div className="flex items-center gap-2 min-w-0">
              <MessageSquare size={13} className="text-text-secondary shrink-0" />
              <span className="text-xs text-text-secondary truncate font-sans" title={String(p.value ?? '')}>
                {snippet || '—'}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      field: 'status',
      headerName: t('WHATSAPP_COLUMN_STATUS'),
      width: 140,
      sortable: true,
      cellRenderer: (p: DataGridCellParams<AdminCommunicationWhatsappLog>) => {
        const statusKey = p.data.status as AdminCommunicationWhatsappLogStatus;
        const conf = STATUS_CONFIG[statusKey] || STATUS_CONFIG.Unknown;
        return (
          <div className="flex h-full items-center">
            <span
              data-testid={`admin_communication-whatsapp-status-${p.data.id}`}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap shadow-card ${conf.bg} ${conf.text} ${conf.border}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${conf.dot}`} />
              <span>{t(ADMIN_COMMUNICATION_WHATSAPP_LOG_STATUS_LABEL[statusKey] ?? 'WHATSAPP_STATUS_UNKNOWN')}</span>
              <span className="font-mono text-xs opacity-75">{conf.icon}</span>
            </span>
          </div>
        );
      },
    },
    {
      field: 'error',
      headerName: t('WHATSAPP_COLUMN_ERROR'),
      width: 150,
      sortable: false,
      cellRenderer: (p: DataGridCellParams<AdminCommunicationWhatsappLog>) => {
        const rawErr = typeof p.value === 'string' ? p.value.trim() : '';
        const err = rawErr
          .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
          .replace(/(?:\+?\d[\d\s\-()]{7,}\d)/g, '[REDACTED_PHONE]');
        if (err) {
          return (
            <div className="flex h-full items-center">
              <span className="inline-flex items-center gap-1 rounded-md bg-danger-bg border border-danger px-2 py-0.5 text-xs font-semibold text-danger-text truncate max-w-36" title={err}>
                <AlertCircle size={11} className="shrink-0 text-danger-text" />
                <span className="truncate">{err}</span>
              </span>
            </div>
          );
        }
        return <div className="flex h-full items-center"><span className="text-text-secondary text-xs font-mono">—</span></div>;
      },
    },
    {
      headerName: t('WHATSAPP_COLUMN_ACTIONS'),
      width: 110,
      sortable: false,
      cellRenderer: (params: DataGridCellParams<AdminCommunicationWhatsappLog>) => (
        <div className="h-full flex items-center justify-center gap-1.5">
          <button
            data-testid={`admin_communication-whatsapp-view-${params.data.id}`}
            type="button"
            onClick={(e) => { e.stopPropagation(); onView(params.data); }}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-success bg-success-bg text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer shadow-card"
            title={t('WHATSAPP_VIEW_ACTION')}
            aria-label={t('WHATSAPP_VIEW_MESSAGE_FOR', { phone: maskWhatsappPhone(params.data.phone) })}
          >
            <Eye size={15} strokeWidth={2.2} />
          </button>
          {params.data.status === 'Failed' && (
            <button
              data-testid={`admin_communication-whatsapp-retry-${params.data.id}`}
              type="button"
              disabled
              onClick={(e) => { e.stopPropagation(); onRetry(params.data.id); }}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-surface text-text-secondary opacity-50 cursor-not-allowed shadow-card"
              title={t('WHATSAPP_RETRY_UNAVAILABLE_TITLE')}
              aria-label={t('WHATSAPP_RETRY_UNAVAILABLE_LABEL')}
            >
              <RotateCcw size={14} strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
        </div>
      ),
    },
  ];
}
export default buildAdminCommunicationWhatsappLogColumns;
