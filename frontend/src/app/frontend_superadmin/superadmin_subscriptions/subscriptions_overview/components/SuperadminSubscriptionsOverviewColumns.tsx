// RESPONSIBILITY: Build typed, localized, accessible table column definitions for subscriptions_overview.
// DATA FLOW: PageClient -> buildSubscriptionsOverviewColumns -> SemanticTable cell renderers.
'use client';

import {
  AlertTriangle,
  Building2,
  CheckCircle,
  Clock,
  Edit,
  History,
  Mail,
  MessageSquare,
  Package,
} from 'lucide-react';
import type { SemanticCellParams, SemanticColumnDef } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewSemanticTableTypes';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import { displayValue } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewDisplayValue';
import {
  resolveSubscriptionCurrency,
  sanitizeBulkWhatsAppPhone,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewBulkWhatsAppUtils';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewFormatters';

const GOOD_STATUSES = new Set(['Active', 'Paid']);
const WARNING_STATUSES = new Set(['Due Soon', 'Trial', 'Grace Period', 'Past Due']);

function getInteractiveTestIdSuffix(value: unknown): string {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  for (const field of ['id', 'uuid', 'recordId', 'tenant', 'name']) {
    const candidate = record[field];
    if (typeof candidate === 'string' || typeof candidate === 'number') return String(candidate);
  }
  return 'missing-domain-id';
}

interface BuildColumnsParams {
  locale: string;
  t: (key: string, values?: Record<string, string | number>) => string;
  onOpenAction: (sub: SuperadminSubscriptionRecord) => void;
  onOpenHistory: (sub: SuperadminSubscriptionRecord) => void;
  onShowToast: (message: string, id?: string) => void;
}

export function buildSubscriptionsOverviewColumns({
  locale,
  t,
  onOpenAction,
  onOpenHistory,
  onShowToast,
}: BuildColumnsParams): SemanticColumnDef[] {
  return [
    {
      headerName: t('COPY.TABLE_COLUMN_TENANT'),
      field: 'tenant',
      flex: 2,
      cellRenderer: (p: SemanticCellParams) => {
        const contact = p.data?.email || p.data?.phone;
        return (
          <div className="flex items-center gap-2.5 py-1">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-primary-subtle text-primary-text">
              <Building2 size={16} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="font-semibold text-text-primary block truncate">{displayValue(p.value as string)}</span>
              <div className="text-xs text-text-secondary truncate">{displayValue(contact as string | undefined)}</div>
            </div>
          </div>
        );
      },
    },
    {
      headerName: t('COPY.TABLE_COLUMN_PLAN'),
      field: 'plan',
      flex: 1.3,
      cellRenderer: (p: SemanticCellParams) => {
        const branches = typeof p.data?.branchesCount === 'number' && p.data.branchesCount > 0 ? p.data.branchesCount : null;
        return (
          <div className="flex flex-col gap-0.5">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-primary-subtle px-2 py-0.5 text-xs font-semibold text-primary-text w-fit">
              <Package size={12} className="text-primary-text" aria-hidden="true" />
              {displayValue(p.value as string)}
            </span>
            <span className="text-xs text-text-secondary">
              {branches !== null ? t('COPY.BRANCHES_ALLOWED_COUNT', { count: branches }) : displayValue(null)}
            </span>
          </div>
        );
      },
    },
    {
      headerName: t('COPY.TABLE_COLUMN_CYCLE_MRR'),
      field: 'mrr',
      flex: 1.2,
      cellRenderer: (p: SemanticCellParams) => (
        <div>
          <p className="text-sm font-bold text-success-text">
            {formatSuperadminSubscriptionsMajorPreviewCurrency(
              Number(p.data?.mrr ?? 0),
              resolveSubscriptionCurrency(p.data?.currency as string | null | undefined),
              locale,
            )}
          </p>
          <span className="inline-flex rounded bg-surface px-1.5 py-0.5 text-xs font-semibold text-text-secondary">
            {displayValue(p.data?.cycle as string | undefined)}
          </span>
        </div>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_STATUS'),
      field: 'status',
      flex: 1.2,
      cellRenderer: (p: SemanticCellParams) => {
        const val = String(p.value ?? '');
        const isGood = GOOD_STATUSES.has(val);
        const isWarning = WARNING_STATUSES.has(val);
        return (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
              isGood
                ? 'border-success-border bg-success-bg text-success-text'
                : isWarning
                  ? 'border-warning-border bg-warning-bg text-warning-text'
                  : 'border-danger-border bg-danger-bg text-danger-text'
            }`}
          >
            {isGood ? <CheckCircle size={12} aria-hidden="true" /> : isWarning ? <Clock size={12} aria-hidden="true" /> : <AlertTriangle size={12} aria-hidden="true" />}
            {displayValue(val)}
          </span>
        );
      },
    },
    {
      headerName: t('COPY.TABLE_COLUMN_ACTIONS'),
      flex: 2.2,
      minWidth: 220,
      sortable: false,
      cellRenderer: (p: SemanticCellParams) => {
        if (!p.data) return null;
        const sub = p.data as unknown as SuperadminSubscriptionRecord;
        const testIdSuffix = getInteractiveTestIdSuffix(p.data);
        return (
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => onOpenAction(sub)}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-primary-subtle px-2.5 py-1.5 text-xs font-semibold text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              aria-label={t('COPY.ACTION_MANAGE_ARIA', { tenant: sub.tenant })}
              title={t('COPY.ACTION_MANAGE_TITLE')}
            >
              <Edit size={14} aria-hidden="true" />
              <span>{t('COPY.ACTION_MANAGE')}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenHistory(sub)}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              aria-label={t('COPY.ACTION_AUDIT_ARIA', { tenant: sub.tenant })}
              title={t('COPY.ACTION_AUDIT_TITLE')}
            >
              <History size={14} aria-hidden="true" />
              <span>{t('COPY.ACTION_AUDIT')}</span>
            </button>
            {sub.phone && (
              <button
                type="button"
                onClick={() => {
                  const phone = sanitizeBulkWhatsAppPhone(sub.phone);
                  if (!phone) return;
                  const msg = t('COPY.WHATSAPP_NOTICE_TEXT', { tenant: sub.tenant, plan: sub.plan, status: sub.status });
                  const popup = window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
                  if (popup) popup.opener = null;
                  onShowToast(t('COPY.TOAST_WHATSAPP_OPENED', { tenant: sub.tenant }), `whatsapp-${sub.id}`);
                }}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-success-border bg-success-bg text-success-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                aria-label={t('COPY.ACTION_WHATSAPP_ARIA', { tenant: sub.tenant })}
                title={t('COPY.ACTION_WHATSAPP_TITLE')}
              >
                <MessageSquare size={14} aria-hidden="true" />
              </button>
            )}
            {sub.email && (
              <a
                href={`mailto:${sub.email}?subject=${encodeURIComponent(t('COPY.EMAIL_NOTICE_SUBJECT', { tenant: sub.tenant }))}&body=${encodeURIComponent(t('COPY.EMAIL_NOTICE_BODY', { tenant: sub.tenant, plan: sub.plan, status: sub.status }))}`}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-info-border bg-info-bg text-info-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                aria-label={t('COPY.ACTION_EMAIL_ARIA', { tenant: sub.tenant })}
                title={t('COPY.ACTION_EMAIL_TITLE')}
                data-testid={`superadmin-subscriptions-overview-mail-${testIdSuffix}`}
              >
                <Mail size={14} aria-hidden="true" />
              </a>
            )}
          </div>
        );
      },
    },
  ];
}
