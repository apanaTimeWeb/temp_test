'use client';

// RESPONSIBILITY: Display invoice details, tax breakdown, and print/download/email/WhatsApp actions with focus trap and EN/HI i18n.
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { Printer, Download, Mail, MessageSquare, X, CheckCircle, CheckCircle2, AlertCircle, Building2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import { generateSuperadminInvoicePrintHtml } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicePrintHtml';
import { SuperadminBillingDownloadSampleInvoicePdf } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesSamplePdf';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesFormatters';
import { useSuperadminBillingInvoicesModalA11y } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoicesModalA11y';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

interface SuperadminBillingInvoiceDetailModalProps {
  invoice: SuperadminBillingInvoiceSample | null;
  isOpen: boolean;
  onClose: () => void;
  onSendEmail?: (inv: SuperadminBillingInvoiceSample) => void;
  onSendWhatsApp?: (inv: SuperadminBillingInvoiceSample) => void;
  onMarkPaid?: (inv: SuperadminBillingInvoiceSample) => void;
}

export default function SuperadminBillingInvoiceDetailModal({
  invoice, isOpen, onClose, onSendEmail, onSendWhatsApp, onMarkPaid,
}: SuperadminBillingInvoiceDetailModalProps) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();
  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { setMounted(true); }, []);
  useModalScrollLock(Boolean(isOpen && invoice && mounted));
  useSuperadminBillingInvoicesModalA11y({
    isOpen: Boolean(isOpen && invoice && mounted),
    containerRef: dialogRef,
    onRequestClose: onClose,
  });

  if (!isOpen || !invoice || !mounted) return null;

  const isPaid = invoice.status === 'Paid';
  const canMarkPaid = Boolean(onMarkPaid && !isPaid && invoice.status !== 'Refunded');
  const paymentRef = invoice.paymentReference || invoice.utr;
  const amountPaise = Math.round((Number(invoice.amount) || 0) * 100);
  const subtotalPaise = invoice.subtotal !== undefined
    ? Math.round(Number(invoice.subtotal) * 100)
    : Math.round(amountPaise / 1.18);
  const totalTaxPaise = amountPaise > 0 ? Math.max(0, amountPaise - subtotalPaise) : Math.round(subtotalPaise * 0.18);
  const subtotal = subtotalPaise / 100;
  const totalTax = totalTaxPaise / 100;
  const isIntraState = Boolean(invoice.cgst && invoice.sgst);
  const cgstDisplay = invoice.cgst ?? Math.floor(totalTaxPaise / 2) / 100;
  const sgstDisplay = invoice.sgst ?? (totalTaxPaise - Math.floor(totalTaxPaise / 2)) / 100;
  const fmt = (inr: number) => FormatCurrency(Math.round(inr * 100), 'INR', locale);
  const STATUS_LABEL_KEYS: Readonly<Record<string, string>> = {
    Paid: 'COPY.PAID',
    Overdue: 'COPY.OVERDUE',
    Pending: 'INVOICES.STATUS_PENDING',
    'Partially Paid': 'INVOICES.STATUS_PARTIALLY_PAID',
    Failed: 'INVOICES.STATUS_FAILED',
    Refunded: 'INVOICES.STATUS_REFUNDED',
  };
  const localizedStatus = STATUS_LABEL_KEYS[invoice.status] ? tCopy(STATUS_LABEL_KEYS[invoice.status]) : invoice.status;

  const handlePrint = () => {
    if (typeof window === 'undefined') return;
    const printWindow = window.open('', '_blank', 'width=800,height=900');
    if (!printWindow) { window.print(); return; }
    printWindow.opener = null;
    printWindow.document.write(generateSuperadminInvoicePrintHtml(invoice));
    printWindow.document.close();
  };

  const handleDefaultEmail = () => {
    if (onSendEmail) { onSendEmail(invoice); return; }
    const email = (invoice.email || '').trim();
    if (!email) { toast.error(tCopy('INVOICES.TOAST_MISSING_EMAIL', { tenant: invoice.tenant }), { id: 'superadmin:billing_invoices:missing-email' }); return; }
    const subject = `Smart Library SaaS Tax Invoice #${invoice.id} - ${invoice.tenant}`;
    const body = `Dear ${invoice.tenant},\n\nPlease find your official SaaS subscription tax invoice #${invoice.id} for ${fmt(invoice.amount)}.\nDue Date: ${invoice.dueDate || 'Upon Receipt'}\nStatus: ${invoice.status}\n\nThank you for partnering with Smart Library!\nSaaS Finance & Treasury Team`;
    window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleDefaultWhatsApp = () => {
    if (onSendWhatsApp) { onSendWhatsApp(invoice); return; }
    let digits = (invoice.phone || '').trim().replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
    if (!digits) { toast.error(tCopy('INVOICES.TOAST_MISSING_PHONE', { tenant: invoice.tenant }), { id: 'superadmin:billing_invoices:missing-phone' }); return; }
    const phone = digits.length === 10 ? `91${digits}` : digits;
    const msg = `Hello ${invoice.tenant}, your Smart Library tax invoice ${invoice.id} for ${fmt(invoice.amount)} (Due: ${invoice.dueDate || 'Upon Receipt'}) is ready.`;
    const popup = window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
  };

  const statusClasses = isPaid
    ? 'bg-success-bg text-success-text border-border'
    : invoice.status === 'Overdue' || invoice.status === 'Failed'
      ? 'bg-danger-bg text-danger-text border-border'
      : invoice.status === 'Refunded'
        ? 'bg-purple-bg text-purple-text border-border'
        : 'bg-warning-bg text-warning-text border-border';

  const modalContent = (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto" onClick={onClose}>
      <div
        ref={dialogRef}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="invoice-detail-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Building2 size={20} className="text-primary-text shrink-0" aria-hidden="true" />
            <div>
              <h2 id="invoice-detail-modal-title" className="text-base sm:text-lg font-bold text-text-primary">
                {tCopy('INVOICES.DETAIL_TITLE')}
              </h2>
              <p className="text-xs text-text-secondary font-mono">{tCopy('INVOICES.DETAIL_SUBTITLE', { id: invoice.id })}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary rounded-lg hover:bg-surface-hover motion-safe:transition-colors cursor-pointer" aria-label={tCopy('INVOICES.DETAIL_CLOSE_ARIA')}>
            <X size={18} />
          </button>
        </div>

        <div className="flex items-start sm:items-center gap-2 rounded-xl bg-info-bg border border-border px-3.5 py-2 text-xs text-info-text">
          <ShieldCheck className="h-4 w-4 shrink-0 text-info-text mt-0.5 sm:mt-0" aria-hidden="true" />
          <span>{tCopy('INVOICES.DETAIL_AUTO_DISPATCH')}</span>
        </div>

        <div className="rounded-xl border border-border bg-input p-4 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between gap-3 border-b border-border pb-3">
            <div>
              <span className="text-xs uppercase tracking-wider text-text-secondary font-semibold">{tCopy('INVOICES.DETAIL_BILLED_TO')}</span>
              <h3 className="text-sm sm:text-base font-bold text-text-primary">{invoice.tenant}</h3>
              {invoice.legalName && <p className="text-xs text-text-primary font-medium">{invoice.legalName}</p>}
              <p className="text-xs text-text-secondary">{invoice.billingAddress || '—'}</p>
              <p className="text-xs text-text-secondary">{invoice.cityStatePin || '—'}</p>
            </div>
            <div className="sm:text-right space-y-1">
              <span className="text-xs uppercase tracking-wider text-text-secondary font-semibold">{tCopy('INVOICES.STATUS_LABEL')}</span>
              <div>
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${statusClasses}`}>
                  {isPaid ? <CheckCircle size={12} aria-hidden="true" /> : <AlertCircle size={12} aria-hidden="true" />}
                  <span>{localizedStatus}</span>
                </span>
              </div>
              <p className="text-xs text-text-secondary">{tCopy('INVOICES.DETAIL_ISSUE_DATE')} <strong className="text-text-primary">{invoice.date}</strong></p>
              <p className="text-xs text-text-secondary">{tCopy('INVOICES.DETAIL_DUE_DATE')} <strong className="text-text-primary">{invoice.dueDate || '—'}</strong></p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-card border border-border"><span className="text-text-secondary block text-xs uppercase font-bold">GSTIN</span><span className="text-text-primary font-mono font-medium">{invoice.gst || '—'}</span></div>
            <div className="p-2.5 rounded-lg bg-card border border-border"><span className="text-text-secondary block text-xs uppercase font-bold">{tCopy('INVOICES.DETAIL_GATEWAY')}</span><span className="text-text-primary font-medium">{invoice.gateway || '—'}</span></div>
            <div className="p-2.5 rounded-lg bg-card border border-border"><span className="text-text-secondary block text-xs uppercase font-bold">{tCopy('INVOICES.METHOD_LABEL')}</span><span className="text-text-primary font-medium">{invoice.method || '—'}</span></div>
            <div className="p-2.5 rounded-lg bg-card border border-border"><span className="text-text-secondary block text-xs uppercase font-bold">{tCopy('INVOICES.CYCLE_LABEL')}</span><span className="text-text-primary font-medium">{invoice.billingCycle || '—'}</span></div>
          </div>

          <div className="w-full overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-zebra text-xs uppercase font-bold text-text-secondary whitespace-nowrap">
                <tr>
                  <th scope="col" className="p-2.5">{tCopy('INVOICES.DETAIL_COL_ITEM')}</th>
                  <th scope="col" className="p-2.5 text-center">{tCopy('INVOICES.DETAIL_COL_SAC')}</th>
                  <th scope="col" className="p-2.5 text-center">{tCopy('INVOICES.DETAIL_COL_QTY')}</th>
                  <th scope="col" className="p-2.5 text-right">{tCopy('INVOICES.DETAIL_COL_RATE')}</th>
                  <th scope="col" className="p-2.5 text-right">{tCopy('INVOICES.DETAIL_COL_AMOUNT')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-text-primary">
                {(invoice.items || [{ description: invoice.planName || 'Platform SaaS Subscription', quantity: 1, rate: subtotal, amount: subtotal, sacCode: '998313' }]).map((item) => (
                  <tr key={`${item.description}-${item.sacCode || '998313'}-${item.quantity}`}>
                    <td className="p-2.5 font-medium">{item.description}</td>
                    <td className="p-2.5 text-center font-mono text-xs text-text-secondary">{item.sacCode || '998313'}</td>
                    <td className="p-2.5 text-center">{item.quantity}</td>
                    <td className="p-2.5 text-right font-mono">{fmt(item.rate)}</td>
                    <td className="p-2.5 text-right font-mono font-bold">{fmt(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row justify-between gap-4 pt-2">
            <div className="text-xs text-text-secondary space-y-1">
              <p className="flex items-center gap-1 text-success-text"><ShieldCheck size={12} aria-hidden="true" /> {tCopy('INVOICES.DETAIL_COMPUTER_GENERATED')}</p>
              {paymentRef && (
                <p className="text-text-primary font-mono">
                  {tCopy('INVOICES.MARK_PAID_REF_SHORT')}: <strong>{paymentRef}</strong>
                  {!invoice.webhookVerified && <span className="ms-1.5 text-warning-text">({tCopy('INVOICES.DETAIL_OFFLINE_VERIFIED')})</span>}
                </p>
              )}
              {invoice.verifiedAt && (
                <p className="text-text-secondary">{tCopy('INVOICES.DETAIL_VERIFIED_AT')}: <span className="font-mono text-text-primary">{invoice.verifiedAt.slice(0, 10)}</span></p>
              )}
              {invoice.creditNoteId && <p className="text-warning-text font-medium">{tCopy('INVOICES.DETAIL_CREDIT_REF', { id: invoice.creditNoteId })}</p>}
            </div>
            <div className="space-y-1.5 min-w-48 text-right text-xs">
              <div className="flex justify-between text-text-secondary"><span>{tCopy('INVOICES.DETAIL_SUBTOTAL')}</span><span className="font-mono text-text-primary">{fmt(subtotal)}</span></div>
              {isIntraState ? (
                <>
                  <div className="flex justify-between text-text-secondary"><span>CGST (9%):</span><span className="font-mono text-text-primary">{fmt(cgstDisplay)}</span></div>
                  <div className="flex justify-between text-text-secondary"><span>SGST (9%):</span><span className="font-mono text-text-primary">{fmt(sgstDisplay)}</span></div>
                </>
              ) : (
                <div className="flex justify-between text-text-secondary"><span>IGST (18%):</span><span className="font-mono text-text-primary">{fmt(totalTax)}</span></div>
              )}
              <div className="flex justify-between pt-1 border-t border-border text-sm font-bold text-text-primary">
                <span>{tCopy('INVOICES.DETAIL_TOTAL')}</span>
                <span className="font-mono text-success-text">{fmt(invoice.amount)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleDefaultEmail} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-purple-bg text-purple-text hover:opacity-90 text-xs font-semibold cursor-pointer motion-safe:active:scale-95 motion-safe:transition-all">
              <Mail size={14} aria-hidden="true" /><span>{tCopy('INVOICES.DETAIL_EMAIL_BTN')}</span>
            </button>
            <button type="button" onClick={handleDefaultWhatsApp} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-success-bg text-success-text hover:opacity-90 text-xs font-semibold cursor-pointer motion-safe:active:scale-95 motion-safe:transition-all">
              <MessageSquare size={14} aria-hidden="true" /><span>{tCopy('INVOICES.DETAIL_WHATSAPP_BTN')}</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canMarkPaid && (
              <button type="button" onClick={() => { onClose(); onMarkPaid?.(invoice); }} className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-border bg-success-bg text-success-text hover:opacity-90 text-xs font-bold cursor-pointer motion-safe:transition-colors">
                <CheckCircle2 size={14} aria-hidden="true" /><span>{tCopy('INVOICES.ACTION_MARK_PAID')}</span>
              </button>
            )}
            <button type="button" onClick={handlePrint} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-colors">
              <Printer size={14} aria-hidden="true" /><span>{tCopy('INVOICES.BTN_PRINT')}</span>
            </button>
            <button type="button" onClick={() => {
              try {
                SuperadminBillingDownloadSampleInvoicePdf(invoice);
              } catch {
                toast.error(tCopy('COPY.SAMPLE_PDF_ENGLISH_ONLY'), { id: 'superadmin:billing_invoices:pdf-ascii-only' });
              }
            }} className="inline-flex min-h-11 items-center gap-1.5 px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-semibold shadow-card motion-safe:active:scale-95 cursor-pointer motion-safe:transition-all">
              <Download size={14} aria-hidden="true" /><span>{tCopy('INVOICES.DETAIL_DOWNLOAD_PDF')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
