'use client';

import { useMemo } from 'react';
import {
  CheckCircle, CheckCircle2, Download, AlertCircle, Eye, RotateCcw as RefundIcon,
  MessageSquare, Mail,
} from 'lucide-react';
import type {
  SemanticColumnDef as ColDef,
  SemanticCellParams as ICellRendererParams,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesSemanticTable';
import { displayValue } from '@/lib/display_value';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesFormatters';
import { SuperadminBillingDownloadSampleInvoicePdf } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesSamplePdf';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';

interface UseBillingColumnsProps {
  handleOpenDetail: (inv: SuperadminBillingInvoiceSample) => void;
  showToast: (msg: string) => void;
  setCreditNoteInvoice: (inv: SuperadminBillingInvoiceSample) => void;
  onMarkPaid: (inv: SuperadminBillingInvoiceSample) => void;
  tCopy: (key: string, values?: Record<string, string | number>) => string;
  locale?: string;
}

export function useSuperadminBillingInvoicesColumns({
  handleOpenDetail,
  showToast,
  setCreditNoteInvoice,
  onMarkPaid,
  tCopy,
  locale = 'en-IN',
}: UseBillingColumnsProps): ColDef<SuperadminBillingInvoiceSample>[] {
  return useMemo<ColDef<SuperadminBillingInvoiceSample>[]>(() => [
    { headerName: tCopy('COPY.TABLE_COLUMN_INVOICE_ID'), field: 'id', flex: 1.1, cellClass: () => 'sa-cell-primary-bold' },
    {
      headerName: tCopy('COPY.TABLE_COLUMN_TENANT_LIBRARY'),
      field: 'tenant',
      flex: 1.5,
      cellRenderer: (p: ICellRendererParams<SuperadminBillingInvoiceSample>) => (
        <div>
          <span className="font-semibold text-text-primary">{displayValue(p.data?.tenant)}</span>
          {p.data?.legalName && <div className="text-xs text-text-secondary truncate">{p.data.legalName}</div>}
        </div>
      ),
    },
    { headerName: tCopy('COPY.TABLE_COLUMN_DATE'), field: 'date', flex: 0.9, cellClass: () => 'sa-cell-muted-sm' },
    {
      headerName: tCopy('COPY.TABLE_COLUMN_AMOUNT'),
      field: 'amount',
      flex: 1,
      cellRenderer: (p: ICellRendererParams<SuperadminBillingInvoiceSample>) => (
        <span className="text-xs font-bold text-success-text font-mono">
          {FormatCurrency(Math.round(Number(p.value ?? 0) * 100), 'INR', locale)}
        </span>
      ),
    },
    {
      headerName: tCopy('COPY.TABLE_COLUMN_STATUS'),
      field: 'status',
      flex: 1,
      cellRenderer: (p: ICellRendererParams<SuperadminBillingInvoiceSample>) => {
        const val = String(p.value ?? '');
        const STATUS_LABEL_KEYS: Readonly<Record<string, string>> = {
          Paid: 'COPY.PAID',
          Overdue: 'COPY.OVERDUE',
          Pending: 'INVOICES.STATUS_PENDING',
          'Partially Paid': 'INVOICES.STATUS_PARTIALLY_PAID',
          Failed: 'INVOICES.STATUS_FAILED',
          Refunded: 'INVOICES.STATUS_REFUNDED',
        };
        const label = STATUS_LABEL_KEYS[val] ? tCopy(STATUS_LABEL_KEYS[val]) : displayValue(val);
        const isPaid = val === 'Paid';
        const isOverdue = val === 'Overdue' || val === 'Failed';
        const isRefunded = val === 'Refunded';
        const ref = p.data?.paymentReference || p.data?.utr;
        const badgeClass = isPaid
          ? 'border-border bg-success-bg text-success-text'
          : isOverdue
            ? 'border-border bg-danger-bg text-danger-text'
            : isRefunded
              ? 'border-border bg-purple-bg text-purple-text'
              : 'border-border bg-warning-bg text-warning-text';
        return (
          <div className="space-y-0.5">
            <span
              title={isPaid && ref ? `${tCopy('INVOICES.MARK_PAID_REF_SHORT')}: ${ref}` : undefined}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold border ${badgeClass}`}
            >
              {isPaid ? <CheckCircle size={10} /> : <AlertCircle size={10} />}
              <span>{label}</span>
            </span>
            {ref && <div className="text-xs font-mono text-text-secondary truncate max-w-28" title={ref}>{ref}</div>}
          </div>
        );
      },
    },
    { headerName: tCopy('COPY.TABLE_COLUMN_METHOD'), field: 'method', flex: 0.9, cellClass: () => 'sa-cell-muted font-mono text-xs' },
    {
      headerName: tCopy('COPY.TABLE_COLUMN_ACTION'),
      flex: 2.5,
      minWidth: 320,
      cellRenderer: (params: ICellRendererParams<SuperadminBillingInvoiceSample>) => {
        if (!params.data) return null;
        const inv = params.data;
        const canMarkPaid = inv.status !== 'Paid' && inv.status !== 'Refunded';
        return (
          <div className="flex items-center gap-1.5 flex-wrap">
            <button type="button" onClick={() => handleOpenDetail(inv)} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-primary-subtle px-2.5 py-1.5 text-xs font-semibold text-primary-text hover:bg-surface-hover cursor-pointer" title={tCopy('INVOICES.ACTION_VIEW_TITLE')}>
              <Eye size={14} aria-hidden="true" /> <span>{tCopy('INVOICES.ACTION_VIEW')}</span>
            </button>
            {canMarkPaid && (
              <button type="button" onClick={() => onMarkPaid(inv)} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-success-bg px-2.5 py-1.5 text-xs font-semibold text-success-text hover:opacity-90 cursor-pointer" title={tCopy('INVOICES.ACTION_MARK_PAID_TITLE')} data-testid={`superadmin_billing_invoices-mark-paid-${inv.id}`}>
                <CheckCircle2 size={14} aria-hidden="true" /> <span>{tCopy('INVOICES.ACTION_MARK_PAID')}</span>
              </button>
            )}
            <button type="button" onClick={() => {
              try {
                SuperadminBillingDownloadSampleInvoicePdf(inv);
              } catch {
                showToast(tCopy('COPY.SAMPLE_PDF_ENGLISH_ONLY'));
              }
            }} className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-lg border border-border bg-success-bg text-success-text hover:opacity-90 cursor-pointer" title={tCopy('INVOICES.ACTION_PDF_TITLE')} aria-label={tCopy('INVOICES.ACTION_PDF_TITLE')}>
              <Download size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                const raw = (inv.phone || '').trim();
                let digits = raw.replace(/\D/g, '');
                if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
                if (!digits) {
                  showToast(tCopy('INVOICES.TOAST_MISSING_PHONE', { tenant: inv.tenant }));
                  return;
                }
                const phone = digits.length === 10 ? `91${digits}` : digits;
                const msg = `Hello ${inv.tenant}, your Smart Library tax invoice ${inv.id} for ₹${inv.amount.toLocaleString(locale)} (Due: ${inv.dueDate || 'Upon Receipt'}) is ready.`;
                const popup = window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
                if (popup) popup.opener = null;
                showToast(tCopy('INVOICES.TOAST_WHATSAPP_OPENED', { tenant: inv.tenant }));
              }}
              className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-lg border border-border bg-success-bg text-success-text hover:opacity-90 cursor-pointer"
              title={tCopy('INVOICES.ACTION_WHATSAPP_TITLE')}
              aria-label={tCopy('INVOICES.ACTION_WHATSAPP_TITLE')}
            >
              <MessageSquare size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                const email = (inv.email || '').trim();
                if (!email) {
                  showToast(tCopy('INVOICES.TOAST_MISSING_EMAIL', { tenant: inv.tenant }));
                  return;
                }
                const subject = `Smart Library SaaS Tax Invoice #${inv.id} - ${inv.tenant}`;
                const body = `Dear ${inv.tenant},\n\nPlease find your official SaaS subscription tax invoice #${inv.id} for ₹${inv.amount.toLocaleString(locale)}.\nDue Date: ${inv.dueDate || 'Upon Receipt'}\nStatus: ${inv.status}\n\nThank you for partnering with Smart Library!\nSaaS Finance Team`;
                window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                showToast(tCopy('INVOICES.TOAST_EMAIL_OPENED', { tenant: inv.tenant }));
              }}
              className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-lg border border-border bg-info-bg text-info-text hover:opacity-90 cursor-pointer"
              title={tCopy('INVOICES.ACTION_EMAIL_TITLE')}
              aria-label={tCopy('INVOICES.ACTION_EMAIL_TITLE')}
            >
              <Mail size={16} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setCreditNoteInvoice(inv)} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-warning-bg px-2.5 py-1.5 text-xs font-semibold text-warning-text hover:opacity-90 cursor-pointer" title={tCopy('INVOICES.ACTION_CREDIT_NOTE_TITLE')}>
              <RefundIcon size={14} aria-hidden="true" /> <span>{tCopy('INVOICES.ACTION_CREDIT_NOTE')}</span>
            </button>
          </div>
        );
      },
    },
  ], [handleOpenDetail, showToast, setCreditNoteInvoice, onMarkPaid, tCopy, locale]);
}
