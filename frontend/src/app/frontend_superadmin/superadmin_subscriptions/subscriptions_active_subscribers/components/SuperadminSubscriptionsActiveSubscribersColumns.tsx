// RESPONSIBILITY: Build typed, localized column definitions for the active subscribers table.
// FLOW: PageClient -> buildSuperadminSubscriptionsActiveSubscribersColumns -> SemanticTable.
'use client';

import { Building2, Mail, MessageSquare, Package } from 'lucide-react';
import type {
  SemanticCellParams,
  SemanticColumnDef,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersSemanticTable';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/types/SuperadminSubscriptionsActiveSubscribersTypes';
import { displayValue } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersDisplayValue';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersFormatters';

type TranslateFn = (key: string, values?: Record<string, string | number>) => string;

function getStableTestIdSuffix(value: unknown): string {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  for (const field of ['id', 'uuid', 'recordId', 'userId', 'subscriberId', 'key', 'name']) {
    const candidate = record[field];
    if (typeof candidate === 'string' || typeof candidate === 'number') return String(candidate);
  }
  return 'missing-domain-id';
}

function normalizeWhatsAppPhone(rawPhone?: string): string {
  const raw = rawPhone?.trim() ?? '';
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.length === 10 ? `91${digits}` : digits;
}

export interface BuildActiveSubscribersColumnsArgs {
  t: TranslateFn;
  locale: string;
  showToast: (message: string) => void;
}

export function buildSuperadminSubscriptionsActiveSubscribersColumns({
  t,
  locale,
  showToast,
}: BuildActiveSubscribersColumnsArgs): SemanticColumnDef[] {
  const formatStatusLabel = (status: string): string => {
    if (status === 'Paid') return t('COPY.STATUS_PAID');
    if (status === 'Due Soon') return t('COPY.STATUS_DUE_SOON');
    if (status === 'Overdue') return t('COPY.STATUS_OVERDUE');
    return status;
  };

  return [
    {
      headerName: t('COPY.TABLE_COLUMN_TENANT'),
      field: 'tenant',
      flex: 1.4,
      cellRenderer: (p: SemanticCellParams) => (
        <div className="flex items-center gap-2.5 py-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-primary-subtle text-primary-text">
            <Building2 size={15} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-text-primary text-xs truncate">
              {displayValue(p.value == null ? null : String(p.value))}
            </p>
            <p className="text-badge text-text-secondary truncate font-mono">
              {displayValue(p.data?.email == null ? null : String(p.data.email))}
            </p>
          </div>
        </div>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_PLAN'),
      field: 'plan',
      flex: 1,
      cellRenderer: (p: SemanticCellParams) => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-border">
          <Package size={11} aria-hidden="true" />
          {displayValue(p.value == null ? null : String(p.value))}
        </span>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_MRR'),
      field: 'mrr',
      flex: 0.8,
      cellRenderer: (p: SemanticCellParams) => (
        <span className="font-mono text-xs font-bold text-success-text">
          {formatSuperadminSubscriptionsMajorPreviewCurrency(p.value, 'INR', locale)}
        </span>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_STATUS'),
      field: 'status',
      flex: 0.8,
      cellRenderer: (p: SemanticCellParams) => {
        const val = String(p.value ?? '');
        const isPaid = val === 'Paid';
        const isDue = val === 'Due Soon';
        return (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-badge font-semibold border ${
              isPaid
                ? 'border-success-border bg-success-bg text-success-text'
                : isDue
                  ? 'border-warning-border bg-warning-bg text-warning-text'
                  : 'border-danger-border bg-danger-bg text-danger-text'
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                isPaid ? 'bg-success' : isDue ? 'bg-warning' : 'bg-danger'
              }`}
            />
            {formatStatusLabel(val)}
          </span>
        );
      },
    },
    {
      headerName: t('COPY.TABLE_COLUMN_NEXT_RENEWAL'),
      field: 'renewalDate',
      flex: 0.9,
      cellRenderer: (p: SemanticCellParams) => {
        const raw = p.value == null || p.value === '' ? null : String(p.value);
        if (!raw) return <span className="font-mono text-xs text-text-secondary">{displayValue(null)}</span>;
        const parsedDate = new Date(raw);
        const formatted = Number.isNaN(parsedDate.getTime())
          ? raw
          : new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(parsedDate);
        return <span className="font-mono text-xs text-text-secondary">{formatted}</span>;
      },
    },
    {
      headerName: t('COPY.TABLE_COLUMN_ACTION'),
      field: 'action',
      sortable: false,
      flex: 0.8,
      cellRenderer: (p: SemanticCellParams) => {
        const sub = p.data as unknown as SuperadminSubscriptionRecord | undefined;
        if (!sub) return null;
        const testIdSuffix = getStableTestIdSuffix(sub);
        const normalizedPhone = normalizeWhatsAppPhone(sub.phone);
        const whatsappGreeting = t('COPY.ROW_WHATSAPP_PREFILL', {
          tenant: sub.tenant,
          plan: sub.plan,
        });
        const emailSubject = t('COPY.ROW_EMAIL_SUBJECT', { tenant: sub.tenant });
        const emailBody = t('COPY.ROW_EMAIL_BODY', {
          contact: sub.billingContact || sub.tenant,
        });

        return (
          <div className="flex items-center gap-1.5 py-1">
            {normalizedPhone && (
              <a
                href={`https://wa.me/${normalizedPhone}?text=${encodeURIComponent(whatsappGreeting)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => showToast(t('COPY.TOAST_WHATSAPP_OPENING', { tenant: sub.tenant }))}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-success-border bg-success-bg text-success-text hover:bg-success hover:text-on-primary motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-xs cursor-pointer"
                title={t('COPY.ROW_WHATSAPP_TITLE', { tenant: sub.tenant })}
                aria-label={t('COPY.ROW_WHATSAPP_ARIA', { tenant: sub.tenant })}
                data-testid={`superadmin-subscriptions-active-subscribers-whatsapp-${testIdSuffix}`}
              >
                <MessageSquare size={15} aria-hidden="true" />
              </a>
            )}

            {sub.email && (
              <a
                href={`mailto:${sub.email}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-xs cursor-pointer"
                title={t('COPY.ROW_EMAIL_TITLE', { tenant: sub.tenant })}
                aria-label={t('COPY.ROW_EMAIL_ARIA', { tenant: sub.tenant })}
              >
                <Mail size={15} aria-hidden="true" />
              </a>
            )}

            {!normalizedPhone && !sub.email && (
              <span className="text-xs text-text-secondary">{displayValue(null)}</span>
            )}
          </div>
        );
      },
    },
  ];
}
