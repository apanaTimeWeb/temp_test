'use client';

import { useMemo } from 'react';
import { Clock, Edit2, Send, Trash2 } from 'lucide-react';
import type { SuperadminCommunicationNotice as Notice } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/types/SuperadminCommunicationNoticesTypes';
import type { SemanticCellParams } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/components/SuperadminCommunicationNoticesSemanticTable';

type ICellRendererParams = SemanticCellParams<Notice>;

export function getSuperadminInteractiveTestIdSuffix(value: unknown): string {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  for (const field of ['id', 'uuid', 'recordId', 'userId', 'noticeId', 'key', 'name']) {
    const candidate = record[field];
    if (typeof candidate === 'string' || typeof candidate === 'number') return String(candidate);
  }
  return 'missing-domain-id';
}

interface UseNoticesColumnsProps {
  openEdit: (n: Notice) => void;
  setBroadcastItem: (n: Notice) => void;
  setDeleteItem: (n: Notice) => void;
  tCopy: (key: string) => string;
}

export function useSuperadminCommunicationNoticesColumns({
  openEdit,
  setBroadcastItem,
  setDeleteItem,
  tCopy,
}: UseNoticesColumnsProps) {
  return useMemo(() => [
    {
      field: 'title',
      headerName: tCopy('COPY.TITLE'),
      width: 220,
      cellRenderer: (p: ICellRendererParams) => (
        <div className="min-w-0">
          <span className="text-text-primary font-bold text-sm tracking-tight block truncate">
            {String(p.value || tCopy('COPY.UNKNOWN'))}
          </span>
          <span className="text-[11px] text-text-secondary truncate block">
            {p.data.category || 'Operational Bulletin'}
          </span>
        </div>
      ),
    },
    {
      field: 'message',
      headerName: tCopy('COPY.MESSAGE'),
      flex: 1,
      minWidth: 220,
      cellRenderer: (p: ICellRendererParams) => (
        <span className="text-text-secondary text-xs truncate block w-full pt-1" title={String(p.value ?? '')}>
          {String(p.value || tCopy('COPY.UNKNOWN'))}
        </span>
      ),
    },
    {
      field: 'priority',
      headerName: tCopy('COPY.NOTICES_PRIORITY_COLUMN'),
      width: 120,
      cellRenderer: (p: ICellRendererParams) => {
        const level = p.data.priority ?? 'STANDARD';
        const style =
          level === 'EMERGENCY'
            ? 'bg-danger-bg text-danger-text border-border'
            : level === 'URGENT'
              ? 'bg-warning-bg text-warning-text border-border'
              : 'bg-info-bg text-info-text border-border';
        const label =
          level === 'EMERGENCY'
            ? tCopy('COPY.NOTICES_PRIORITY_EMERGENCY')
            : level === 'URGENT'
              ? tCopy('COPY.NOTICES_PRIORITY_URGENT')
              : tCopy('COPY.NOTICES_PRIORITY_STANDARD');
        return (
          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${style}`}>
            {label}
          </span>
        );
      },
    },
    {
      field: 'audienceScope',
      headerName: tCopy('COPY.NOTICES_AUDIENCE_COLUMN'),
      width: 210,
      cellRenderer: (p: ICellRendererParams) => {
        const targetCount = p.data.targetLibraryIds?.length ?? p.data.targetLibrariesCount ?? 0;
        const rawLibLabel = tCopy('COPY.NOTICES_LIBRARIES_SHORT');
        const libLabel = targetCount === 1 && rawLibLabel === 'Libraries' ? 'Library' : rawLibLabel;
        const scopeLabel = p.data.audienceScope === 'SPECIFIC_LIBRARIES'
          ? `${targetCount} ${libLabel}`
          : tCopy('COPY.NOTICES_AUDIENCE_ALL_SHORT');
        const roles = (p.data.targetRoles ?? ['ADMIN', 'MANAGER'])
          .map((r) => (r === 'ADMIN' ? 'Admin' : 'Manager'))
          .join(', ');
        const channels = (p.data.deliveryChannels ?? ['IN_APP'])
          .map((c) => (c === 'IN_APP' ? tCopy('COPY.NOTICES_CHANNEL_IN_APP_SHORT') : tCopy('COPY.NOTICES_CHANNEL_WHATSAPP_SHORT')))
          .join(' · ');
        return (
          <div className="min-w-0 space-y-0.5">
            <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-primary-subtle px-2 py-0.5 text-[11px] font-semibold text-primary-text">
              {scopeLabel} · {roles}
            </span>
            <span className="block text-[10px] text-text-secondary truncate">{channels}</span>
          </div>
        );
      },
    },
    {
      field: 'status',
      headerName: tCopy('COPY.STATUS'),
      width: 130,
      cellRenderer: (p: ICellRendererParams) => (
        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${p.value === 'Active' ? 'bg-success-bg text-success-text border border-border' : 'bg-surface text-text-secondary border border-border'}`}>
          {p.value === 'Active' ? tCopy('COPY.ACTIVE_STATUS') : tCopy('COPY.EXPIRED_STATUS')}
        </span>
      ),
    },
    {
      field: 'validTill',
      headerName: tCopy('COPY.VALID_TILL'),
      width: 130,
      cellRenderer: (p: ICellRendererParams) => (
        <span className="font-mono text-xs text-text-secondary flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-info-text shrink-0" aria-hidden="true" />
          {String(p.value || tCopy('COPY.UNKNOWN'))}
        </span>
      ),
    },
    {
      field: 'postedByName',
      headerName: tCopy('COPY.POSTED_BY'),
      width: 150,
      cellRenderer: (p: ICellRendererParams) => (
        <span className="text-text-secondary text-xs truncate block">
          {p.data.postedByName || tCopy('COPY.NOTICES_AUTHOR_FALLBACK')}
        </span>
      ),
    },
    {
      headerName: tCopy('COPY.ACTIONS'),
      width: 140,
      sortable: false,
      cellRenderer: (params: ICellRendererParams) => (
        <div className="h-full flex items-center gap-2 py-1">
          <button
            type="button"
            onClick={() => openEdit(params.data)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center p-2 rounded-lg border border-border bg-info-bg text-info-text hover:opacity-90 motion-safe:transition-all cursor-pointer"
            title={tCopy('COPY.EDIT')}
            aria-label={tCopy('COPY.EDIT')}
            data-testid={`superadmin-communication-communication-notices-edit-1-${getSuperadminInteractiveTestIdSuffix(params.data)}`}
          >
            <Edit2 size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setBroadcastItem(params.data)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center p-2 rounded-lg border border-border bg-success-bg text-success-text hover:opacity-90 motion-safe:transition-all cursor-pointer"
            title={tCopy('COPY.BROADCAST')}
            aria-label={tCopy('COPY.BROADCAST')}
            data-testid={`superadmin-communication-communication-notices-broadcast-2-${getSuperadminInteractiveTestIdSuffix(params.data)}`}
          >
            <Send size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteItem(params.data)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center p-2 rounded-lg border border-border bg-danger-bg text-danger-text hover:opacity-90 motion-safe:transition-all cursor-pointer"
            title={tCopy('COPY.DELETE')}
            aria-label={tCopy('COPY.DELETE')}
            data-testid={`superadmin-communication-communication-notices-delete-3-${getSuperadminInteractiveTestIdSuffix(params.data)}`}
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ], [openEdit, setBroadcastItem, setDeleteItem, tCopy]);
}
