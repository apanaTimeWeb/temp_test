'use client';

import { useState, useMemo, useCallback } from 'react';
import { SUPERADMIN_BILLING_INVOICES_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/config/superadmin_billing_invoices.url_config';
import { useSuperadminBillingInvoices } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoices';
import { toast } from 'sonner';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  Plus, ShieldAlert, Receipt, RefreshCw,
  CreditCard, BarChart3, Zap, ShieldCheck,
} from 'lucide-react';
import SuperadminBillingInvoicesSemanticTable from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesSemanticTable';
import SuperadminBillingInvoicesListSkeleton from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesListSkeleton';
import {
  downloadSuperadminInvoicesCsv,
  downloadSuperadminInvoicesExcel,
  printSuperadminInvoicesRoster,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesExportUtils';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import SuperadminBillingInvoicesKpiCards from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesKpiCards';
import SuperadminBillingInvoicesFilterBar from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesFilterBar';
import SuperadminBillingCreateInvoiceModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreateInvoiceModal';
import SuperadminBillingInvoiceDetailModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoiceDetailModal';
import SuperadminPaymentFailureRulesModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminPaymentFailureRulesModal';
import SuperadminBillingCreditNoteModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreditNoteModal';
import { useSuperadminBillingInvoicesColumns } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesTableColumns';

export default function SuperadminBillingInvoicesPageClient({ initialFilter }: { initialFilter?: string } = {}) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const {
    invoices,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
    handleCreateInvoice,
    handleIssueCreditNote,
    isCreating,
    isIssuingCreditNote,
  } = useSuperadminBillingInvoices();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialFilter === 'outstanding' ? 'Overdue' : 'all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [selectedInvoice, setSelectedInvoice] = useState<SuperadminBillingInvoiceSample | null>(null);
  const [creditNoteInvoice, setCreditNoteInvoice] = useState<SuperadminBillingInvoiceSample | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isFailureRulesOpen, setIsFailureRulesOpen] = useState(false);

  const showToast = useCallback((msg: string) => { toast.message(msg, { id: 'superadmin:superadmin_billing:feedback' }); }, []);
  const handleOpenDetail = useCallback((inv: SuperadminBillingInvoiceSample) => { setSelectedInvoice(inv); setIsDetailOpen(true); }, []);

  const handleRunAutoInvoice = () => {
    toast.info('Select a tenant and plan to generate a recurring billing invoice.', {
      id: 'superadmin:billing_invoices:auto-invoice-prompt',
    });
    setIsCreateOpen(true);
  };

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.status.toLowerCase() !== statusFilter.toLowerCase()) return false;
      if (methodFilter !== 'all' && inv.method.toLowerCase() !== methodFilter.toLowerCase()) return false;
      const q = searchQuery.trim().toLowerCase();
      return !q || inv.id.toLowerCase().includes(q) || inv.tenant.toLowerCase().includes(q) || inv.method.toLowerCase().includes(q);
    });
  }, [invoices, searchQuery, statusFilter, methodFilter]);

  const colDefs = useSuperadminBillingInvoicesColumns({
    handleOpenDetail,
    showToast,
    setCreditNoteInvoice,
    tCopy,
  });

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      {/* Hero Header */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
                <Receipt size={24} aria-hidden="true" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                Billing, Invoices & Payment Engine
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-success-bg px-3 py-1 text-xs font-semibold text-success-text">
                <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" /> SAC 998313 GST Ready
              </span>
            </div>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
              Multi-tenant recurring invoice generation, UPI/Card/Netbanking gateway settlement, automated dunning, and GST compliance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isLoading || isFetching}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-all"
              title="Refresh billing invoices"
            >
              <RefreshCw size={13} className={isLoading || isFetching ? 'motion-safe:animate-spin text-primary-text' : 'text-primary-text'} />
              <span>Refresh</span>
            </button>
            <button type="button" onClick={handleRunAutoInvoice} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-success-bg text-success-text hover:opacity-90 text-xs font-semibold cursor-pointer motion-safe:transition-all">
              <Zap size={13} /> <span>Run Auto-Invoice Job</span>
            </button>
            <button type="button" onClick={() => setIsCreateOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card cursor-pointer motion-safe:transition-all">
              <Plus size={14} /> <span>Create Invoice</span>
            </button>
            <button type="button" onClick={() => setIsFailureRulesOpen(true)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-warning-bg text-warning-text hover:opacity-90 text-xs font-semibold cursor-pointer motion-safe:transition-all">
              <ShieldAlert size={13} /> <span>Failure Rules</span>
            </button>
          </div>
        </div>

        {/* Sibling Submodule Navigation */}
        <div className="flex items-center gap-2 mt-6 pt-4 border-t border-border overflow-x-auto pb-1 text-xs font-semibold">
          <Link
            href={SUPERADMIN_BILLING_INVOICES_ROUTES.SUPERADMIN_BILLING_INVOICES_URLS.PAGE}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary text-on-primary shadow-card whitespace-nowrap"
          >
            <Receipt size={14} /> <span>Tax Invoices & Billing</span>
          </Link>
          <Link
            href={SUPERADMIN_BILLING_INVOICES_ROUTES.SUPERADMIN_BILLING_INVOICES_URLS.TRANSACTIONS}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover whitespace-nowrap motion-safe:transition-colors"
          >
            <CreditCard size={14} /> <span>Transactions & Ledger</span>
          </Link>
          <Link
            href={SUPERADMIN_BILLING_INVOICES_ROUTES.SUPERADMIN_BILLING_INVOICES_URLS.REVENUE_REPORTS}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover whitespace-nowrap motion-safe:transition-colors"
          >
            <BarChart3 size={14} /> <span>Outstanding & Revenue</span>
          </Link>
        </div>
      </div>

      {/* Cost Protection Banner */}
      <div className="flex items-start sm:items-center gap-2 rounded-xl border border-border bg-info-bg px-3.5 py-2 text-xs font-medium text-info-text">
        <ShieldCheck className="h-4 w-4 text-info-text shrink-0 mt-0.5 sm:mt-0" />
        <span><strong>Platform Billing Cost Protection:</strong> Automated 1x recurring invoices are generated by billing engine. Manual re-sends and payment reminders use Free WhatsApp Web / Email Client (Zero API Cost).</span>
      </div>

      {/* Error Banner */}
      {isError && (
        <div className="p-4 rounded-2xl border border-border bg-danger-bg text-danger-text text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2" role="alert">
          <span>Failed to load billing invoices: {error instanceof Error ? error.message : 'Server error'}</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="font-bold underline hover:no-underline cursor-pointer self-start sm:self-auto"
          >
            Retry Query
          </button>
        </div>
      )}

      {/* Invoices Workspace */}
      {isLoading ? (
        <SuperadminBillingInvoicesListSkeleton />
      ) : (
        <div className="space-y-6">
          <SuperadminBillingInvoicesKpiCards invoices={invoices} />
          <SuperadminBillingInvoicesFilterBar
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            methodFilter={methodFilter}
            setMethodFilter={setMethodFilter}
            onReset={() => {
              setSearchQuery('');
              setStatusFilter('all');
              setMethodFilter('all');
            }}
            onExportCsv={() => {
              downloadSuperadminInvoicesCsv(filteredInvoices);
              showToast('Invoices statement exported as CSV');
            }}
            onExportExcel={() => {
              downloadSuperadminInvoicesExcel(filteredInvoices);
              showToast('Invoices statement exported as Excel (.xls)');
            }}
            onPrint={() => printSuperadminInvoicesRoster(filteredInvoices)}
            filteredCount={filteredInvoices.length}
            totalCount={invoices.length}
          />
          <SuperadminBillingInvoicesSemanticTable rowData={filteredInvoices} columnDefs={colDefs} pagination paginationPageSize={10} />
        </div>
      )}

      <SuperadminBillingCreateInvoiceModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateInvoice}
        isSubmitting={isCreating}
        nextInvoiceSequence={
          invoices.reduce((maxSeq, inv) => {
            const match = /^INV-2026-(\d+)$/.exec(inv.invoiceNumber || inv.id);
            const num = match ? Number(match[1]) : 0;
            return num > maxSeq ? num : maxSeq;
          }, 0) + 1
        }
      />
      <SuperadminBillingInvoiceDetailModal invoice={selectedInvoice} isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)} />
      <SuperadminPaymentFailureRulesModal isOpen={isFailureRulesOpen} onClose={() => setIsFailureRulesOpen(false)} />
      {creditNoteInvoice && (
        <SuperadminBillingCreditNoteModal
          invoice={creditNoteInvoice}
          onClose={() => setCreditNoteInvoice(null)}
          isSubmitting={isIssuingCreditNote}
          onCreditNoteIssued={(cnId, amt, rsn) =>
            handleIssueCreditNote({
              invoiceId: creditNoteInvoice.backendId ?? creditNoteInvoice.id,
              cnId,
              amount: amt,
              reason: rsn,
            })
          }
        />
      )}
    </div>
  );
}
