'use client';

import type { Notice } from '@/app/frontend_admin/admin_communication/communication_notices/types/AdminCommunicationNoticesComponentTypes';
import type { DataGridCellParams, DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { Building2, Edit2, Eye, Pin, Send, Trash2 } from 'lucide-react';

interface BuildNoticeColumnsParams {
  t: (key: string, values?: Record<string, string | number | Date>) => string;
  onEdit: (notice: Notice) => void;
  onBroadcast: (notice: Notice) => void;
  onDelete: (notice: Notice) => void;
}

export function buildAdminCommunicationNoticeColumns({
  t,
  onEdit,
  onBroadcast,
  onDelete,
}: BuildNoticeColumnsParams): readonly DataGridColumn<Notice>[] {
  return [
    {
      field: 'title',
      headerName: t('NOTICE_COLUMN_TITLE'),
      width: 195,
      sortable: true,
      cellRenderer: (p: DataGridCellParams<Notice>) => {
        const isEmerg = p.data.priority === 'EMERGENCY' || p.data.isEmergency;
        const showReadCount = p.data.readCount != null && p.data.readCount > 0;
        return (
          <div className="flex items-center gap-1.5 flex-wrap mt-2">
            {p.data.isPinned === true && (
              <span data-testid={`admin_communication-notice-pinned-${p.data.id}`} className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold bg-info-bg text-primary-text border border-primary whitespace-nowrap">
                <Pin size={12} aria-hidden="true" />
                {t('NOTICE_PINNED_BADGE')}
              </span>
            )}
            {Boolean(p.data.superadminNoticeId) && (
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold bg-surface-highlight text-text-secondary border border-border whitespace-nowrap">
                {t('NOTICE_PLATFORM_SYNCED_BADGE')}
              </span>
            )}
            <span className={`font-semibold ${isEmerg ? 'text-danger-text font-bold' : 'text-primary-text'}`}>{p.data.title}</span>
            {isEmerg && (
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-extrabold bg-danger-bg text-danger-text border border-danger motion-safe:animate-pulse">
                {t('NOTICE_BADGE_EMERGENCY')}
              </span>
            )}
            {showReadCount && (
              <span data-testid={`admin_communication-notice-read-count-${p.data.id}`} className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium bg-surface-highlight text-text-secondary border border-border whitespace-nowrap">
                <Eye size={12} aria-hidden="true" />
                {t('NOTICE_READ_COUNT_LABEL', { count: p.data.readCount! })}
              </span>
            )}
          </div>
        );
      },
    },
    {
      field: 'targetBranch',
      headerName: t('NOTICE_COLUMN_TARGET_BRANCH'),
      width: 125,
      sortable: true,
      cellRenderer: (p: DataGridCellParams<Notice>) => (
        <span className="inline-flex max-w-full items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-xs font-medium text-text-primary mt-2 whitespace-nowrap truncate" title={p.data.targetBranch ?? t('NOTICE_ALL_BRANCHES')}>
          <Building2 size={12} className="text-primary-text shrink-0" />
          <span className="truncate">{p.data.targetBranch ?? t('NOTICE_ALL_BRANCHES')}</span>
        </span>
      ),
    },
    {
      field: 'channels',
      headerName: t('NOTICE_COLUMN_CHANNELS'),
      width: 100,
      sortable: false,
      cellRenderer: (p: DataGridCellParams<Notice>) => {
        const channels = p.data.channels ?? [];
        const hasExt = channels.includes('whatsapp') || channels.includes('email') || channels.includes('sms');
        return (
          <div className="flex items-center gap-1 mt-2 flex-wrap">
            {channels.includes('whatsapp') && (
              <span className="rounded px-1.5 py-0.5 text-xs font-bold bg-success-bg text-success-text border border-success" title={t('NOTICE_CHANNEL_WA_TITLE')}>
                {t('NOTICE_CHANNEL_WA_SHORT')}
              </span>
            )}
            {channels.includes('email') && (
              <span className="rounded px-1.5 py-0.5 text-xs font-bold bg-info-bg text-info-text border border-info" title={t('NOTICE_CHANNEL_EMAIL_TITLE')}>
                {t('NOTICE_CHANNEL_EMAIL_SHORT')}
              </span>
            )}
            {channels.includes('sms') && (
              <span className="rounded px-1.5 py-0.5 text-xs font-bold bg-warning-bg text-warning-text border border-warning" title={t('NOTICE_CHANNEL_SMS_TITLE')}>
                {t('NOTICE_CHANNEL_SMS_SHORT')}
              </span>
            )}
            {(channels.includes('in_app') || channels.includes('push') || !hasExt) && (
              <span className="rounded px-1.5 py-0.5 text-xs font-medium bg-surface-highlight text-text-secondary border border-border">
                {t('NOTICE_CHANNEL_PORTAL_SHORT')}
              </span>
            )}
          </div>
        );
      },
    },
    {
      field: 'message',
      headerName: t('NOTICE_COLUMN_MESSAGE'),
      flex: 1,
      minWidth: 160,
      cellRenderer: (p: DataGridCellParams<Notice>) => (
        <span className="text-text-secondary text-sm truncate block w-full pt-1" title={p.data.message}>
          {p.data.message}
        </span>
      ),
    },
    {
      field: 'status',
      headerName: t('NOTICE_COLUMN_STATUS'),
      width: 96,
      sortable: true,
      cellRenderer: (p: DataGridCellParams<Notice>) => (
        <span
          data-testid="admin_communication-page-state-001"
          className={`inline-flex min-h-6 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${
            p.value === 'Active' ? 'bg-success-bg text-success-text border-success' : 'bg-warning-bg text-warning-text border-warning'
          } mt-2`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${p.value === 'Active' ? 'bg-success motion-safe:animate-pulse' : 'bg-warning'}`} />
          {p.value === 'Active' ? t('NOTICE_STATUS_ACTIVE') : p.value === 'Expired' ? t('NOTICE_STATUS_EXPIRED') : t('NOTICE_STATUS_UNKNOWN')}
        </span>
      ),
    },
    {
      field: 'validTill',
      headerName: t('NOTICE_COLUMN_VALID_TILL'),
      width: 102,
      sortable: true,
      cellRenderer: (p: DataGridCellParams<Notice>) => <span className="font-mono text-text-secondary text-xs whitespace-nowrap">{p.data.validTill}</span>,
    },
    {
      field: 'postedBy',
      headerName: t('NOTICE_COLUMN_POSTED_BY'),
      width: 100,
      sortable: true,
      cellRenderer: (p: DataGridCellParams<Notice>) => <span className="block truncate text-text-secondary text-xs" title={p.data.postedBy}>{p.data.postedBy}</span>,
    },
    {
      field: 'postedDate',
      headerName: t('NOTICE_COLUMN_POSTED_DATE'),
      width: 102,
      sortable: true,
      cellRenderer: (p: DataGridCellParams<Notice>) => <span className="font-mono text-text-secondary text-xs whitespace-nowrap">{p.data.postedDate}</span>,
    },
    {
      headerName: t('NOTICE_COLUMN_ACTIONS'),
      width: 156,
      minWidth: 156,
      pinned: 'right',
      sortable: false,
      cellRenderer: (params: DataGridCellParams<Notice>) => {
        const isPlatformSynced = Boolean(params.data.superadminNoticeId);
        return (
        <div className="h-full flex items-center gap-1.5">
          <button
            data-testid={`admin_communication-notice-edit-${params.data.id}`}
            type="button"
            disabled={isPlatformSynced}
            title={isPlatformSynced ? t('NOTICE_PLATFORM_SYNCED_READONLY') : t('NOTICE_ROW_EDIT_ARIA', { title: params.data.title })}
            onClick={(e) => { e.stopPropagation(); onEdit(params.data); }}
            aria-label={t('NOTICE_ROW_EDIT_ARIA', { title: params.data.title })}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-info bg-info-bg text-info-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:hover:scale-105 motion-safe:transition-all disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Edit2 size={16} strokeWidth={2} />
          </button>
          <button
            data-testid={`admin_communication-notice-broadcast-${params.data.id}`}
            type="button"
            onClick={(e) => { e.stopPropagation(); onBroadcast(params.data); }}
            aria-label={t('NOTICE_ROW_BROADCAST_ARIA', { title: params.data.title })}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-primary bg-info-bg text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:hover:scale-105 motion-safe:transition-all disabled:cursor-not-allowed disabled:opacity-50"
            title={t('NOTICE_ROW_BROADCAST_ARIA', { title: params.data.title })}
          >
            <Send size={16} strokeWidth={2} />
          </button>
          <button
            data-testid={`admin_communication-notice-delete-${params.data.id}`}
            type="button"
            disabled={isPlatformSynced}
            title={isPlatformSynced ? t('NOTICE_PLATFORM_SYNCED_READONLY') : t('NOTICE_ROW_DELETE_ARIA', { title: params.data.title })}
            onClick={(e) => { e.stopPropagation(); onDelete(params.data); }}
            aria-label={t('NOTICE_ROW_DELETE_ARIA', { title: params.data.title })}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-danger bg-danger-bg text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:hover:scale-105 motion-safe:transition-all disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 size={16} strokeWidth={2} />
          </button>
        </div>
        );
      },
    },
  ];
}
