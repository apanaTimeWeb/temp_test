'use client';
// RESPONSIBILITY: Render comprehensive invoice details, payment breakdown, and gateway transaction ledger in a Cyber-Luxury modal.

import React from 'react';
import { X, Receipt, CheckCircle2, Clock, AlertOctagon, RefreshCw, Printer, ShieldCheck } from 'lucide-react';
import type { BillingReportTableRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/types/SuperadminAnalyticsBillingReportsTypes';
import { BILLING_PAYMENT_STATUS_COLORS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/constants/SuperadminAnalyticsBillingReportsConstants';
import { formatBillingCurrency, printBillingReportsRoster } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/utils/SuperadminAnalyticsBillingReportsFormatters';

interface Props {
  record: BillingReportTableRecord | null;
  onClose: () => void;
}

export function SuperadminAnalyticsBillingReportsDetailModal({ record, onClose }: Props) {
  if (!record) return null;

  const statusCfg = BILLING_PAYMENT_STATUS_COLORS[record.paymentStatus] ?? {
    bg: 'bg-input border-border',
    text: 'text-text-secondary',
  };

  const taxAmount = record.taxMinor ?? 0;
  const subtotalAmount = Math.max(0, record.amountMinor - taxAmount);
  const taxPercent = subtotalAmount > 0 ? Math.round((taxAmount / subtotalAmount) * 100) : 0;

  const handlePrint = () => {
    printBillingReportsRoster([record], `Invoice ${record.invoiceNumber || record.id}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="billing-detail-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl p-6 sm:p-7 rounded-3xl border border-border bg-card text-text-primary shadow-dialog space-y-5 motion-safe:animate-in motion-safe:fade-in-50 motion-safe:zoom-in-95 max-h-[90vh] overflow-y-auto scrollbar-thin"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Modal Header ── */}
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary-subtle border border-border text-primary-text flex items-center justify-center shadow-card shrink-0">
              <Receipt size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="billing-detail-modal-title" className="text-base sm:text-lg font-black text-text-primary tracking-tight">
                  Invoice Ledger
                </h2>
                <span className="font-mono text-xs font-bold text-primary-text px-2 py-0.5 rounded-md bg-primary-subtle border border-border">
                  {record.invoiceNumber || '—'}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                {record.libraryName || '—'} • <span className="text-text-primary">{record.branchName || '—'}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors"
            aria-label="Close invoice details"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── Top Financial Highlight Card ── */}
        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-surface-highlight flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">Total Settled Amount</span>
            <div className="text-2xl sm:text-3xl font-black text-text-primary font-mono mt-0.5">
              {formatBillingCurrency(record.amountMinor)}
            </div>
            <p className="text-xs text-text-secondary mt-1">
              Includes {taxPercent}% Tax / GST ({formatBillingCurrency(taxAmount)})
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-1.5">
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-black border uppercase tracking-wider shadow-card ${statusCfg.bg} ${statusCfg.text}`}>
              {record.paymentStatus}
            </span>
            <span className="text-xs font-mono text-text-secondary">
              Issued: {record.invoiceDate || '—'}
            </span>
          </div>
        </div>

        {/* ── Detailed Breakdown Grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {/* Subscription & Account Info */}
          <div className="p-4 rounded-2xl bg-input border border-border space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-info-text flex items-center gap-1.5">
              <ShieldCheck size={13} />
              <span>Subscription & Account</span>
            </h3>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-text-secondary">Library:</span>
                <span className="font-semibold text-text-primary text-right">{record.libraryName || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Branch Unit:</span>
                <span className="font-medium text-text-primary">{record.branchName || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Subscription Tier:</span>
                <span className="font-semibold text-info-text">{record.planName || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Billing Cadence:</span>
                <span className="font-mono text-text-primary uppercase">{record.billingCycle || '—'}</span>
              </div>
            </div>
          </div>

          {/* Payment & Gateway Breakdown */}
          <div className="p-4 rounded-2xl bg-input border border-border space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-success-text flex items-center gap-1.5">
              <CheckCircle2 size={13} />
              <span>Payment & Settlement</span>
            </h3>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-text-secondary">Payment Gateway:</span>
                <span className="font-semibold text-text-primary">{record.paymentMethod.replace(/_/g, ' ')}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-secondary">Transaction ID:</span>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-card border border-border text-primary-text truncate max-w-[140px]">
                  {record.transactionId || '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Due Date:</span>
                <span className="font-mono text-text-primary">{record.dueDate || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Settled At:</span>
                <span className="font-mono text-text-primary">{record.paidAt ?? 'Awaiting Confirmation'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Financial Ledger Subtotal & Tax Row ── */}
        <div className="p-4 rounded-2xl bg-input border border-border space-y-2 text-xs">
          <div className="flex justify-between text-text-secondary">
            <span>Base Subscription Fee:</span>
            <span className="font-mono text-text-primary">{formatBillingCurrency(subtotalAmount)}</span>
          </div>
          <div className="flex justify-between text-text-secondary">
            <span>Integrated GST / Tax ({taxPercent}%):</span>
            <span className="font-mono text-text-primary">{formatBillingCurrency(taxAmount)}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-border font-bold text-text-primary text-sm">
            <span>Gross Payable Total:</span>
            <span className="font-mono text-success-text">{formatBillingCurrency(record.amountMinor)}</span>
          </div>
        </div>

        {/* ── Footer Actions ── */}
        <div className="flex items-center justify-between pt-2 border-t border-border gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-border bg-input hover:bg-surface-hover text-text-primary motion-safe:transition-all cursor-pointer motion-safe:active:scale-95 shadow-card"
          >
            <Printer size={13} />
            <span>Print Invoice</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}
