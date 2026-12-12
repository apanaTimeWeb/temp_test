'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import {
  fetchBillingInvoices,
  createBillingInvoice,
  issueCreditNote,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api';
import { SUPERADMIN_BILLING_INVOICES_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/config/superadmin_billing_invoices.url_config';
import { toast } from 'sonner';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Plus, ShieldAlert, Receipt,
  CreditCard, BarChart3, Zap, ShieldCheck,
} from 'lucide-react';
import SuperadminBillingInvoicesSemanticTable from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesSemanticTable';
import {
  downloadSuperadminInvoicesCsv,
  downloadSuperadminInvoicesExcel,
  printSuperadminInvoicesRoster,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesExportUtils';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import { SUPERADMIN_BILLING_SAMPLE_INVOICES } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/mocks/fixtures/SuperadminBillingInvoicesSampleMockFixtures';
import SuperadminBillingInvoicesKpiCards from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesKpiCards';
import SuperadminBillingInvoicesFilterBar from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesFilterBar';
import SuperadminBillingCreateInvoiceModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreateInvoiceModal';
import SuperadminBillingInvoiceDetailModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoiceDetailModal';
import SuperadminPaymentFailureRulesModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminPaymentFailureRulesModal';
import SuperadminBillingCreditNoteModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreditNoteModal';
import SuperadminBillingTransactionsLedger from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingTransactionsLedger';
import SuperadminBillingOutstandingRevenueReports from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingOutstandingRevenueReports';
import { useSuperadminBillingInvoicesColumns } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesTableColumns';

type BillingTab = 'invoices' | 'transactions' | 'reports';

export default function SuperadminBillingInvoicesPageClient({ initialFilter }: { initialFilter?: string } = {}) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();
  const searchParams = useSearchParams();
  const router = useRouter();

  const urlTab = (searchParams?.get('tab') as BillingTab) || 'invoices';
  const [activeTab, setActiveTab] = useState<BillingTab>(urlTab);
  const [invoices, setInvoices] = useState<SuperadminBillingInvoiceSample[]>(() =>
    isFrontendDemoModeEnabled() ? [...SUPERADMIN_BILLING_SAMPLE_INVOICES] : [],
  );

  useEffect(() => {
    let active = true;
    void fetchBillingInvoices().then((res) => {
      if (!res.success && !isFrontendDemoModeEnabled()) {
        throw new Error(res.message || 'Failed to load billing invoices');
      }
      const items = extractSuperadminArray(res);
      if (active && items) {
        setInvoices(items as SuperadminBillingInvoiceSample[]);
      }
    }).catch((err) => {
      if (!isFrontendDemoModeEnabled()) {
        toast.error(err instanceof Error ? err.message : 'Failed to load billing invoices', { id: 'superadmin:billing_invoices:load-error' });
      }
    });
    return () => { active = false; };
  }, []);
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
  const toCreateInvoicePayload = (inv: SuperadminBillingInvoiceSample) => ({
    invoiceId: /^INV-2026-\d{4}$/.test(inv.id) ? inv.id : `INV-2026-${String(Math.floor(1000 + Math.random() * 9000))}`,
    tenant: inv.tenant,
    ...(inv.legalName ? { legalName: inv.legalName } : {}),
    ...(inv.billingAddress ? { billingAddress: inv.billingAddress } : {}),
    ...(inv.cityStatePin ? { cityStatePin: inv.cityStatePin } : {}),
    ...(inv.gst && inv.gst.trim().length === 15 ? { gst: inv.gst.trim() } : {}),
    subtotal: Number(inv.subtotal || inv.amount || 1),
    discount: 0,
    taxType: (inv.igst ?? 0) > 0 ? 'inter' : 'intra',
    method: inv.method || 'UPI',
    status: inv.status || 'Pending',
    billingCycle: inv.billingCycle === 'Annual' || (inv.billingCycle as string) === 'Yearly' ? 'Annual' : 'Monthly',
    ...(inv.email ? { email: inv.email } : {}),
    ...(inv.phone ? { phone: inv.phone } : {}),
  });

  const handleCreateInvoice = useCallback((newInv: SuperadminBillingInvoiceSample) => {
    setInvoices((prev) => [newInv, ...prev]);
    void createBillingInvoice(toCreateInvoicePayload(newInv), createIdempotencyKey())
      .then((res) => {
        if (!res.success) {
          throw new Error(res.message || 'Failed to create billing invoice');
        }
        showToast(`Created Platform Tax Invoice ${newInv.id} for ${newInv.tenant}`);
      })
      .catch((err) => {
        setInvoices((prev) => prev.filter((item) => item.id !== newInv.id));
        toast.error(err instanceof Error ? err.message : 'Failed to create billing invoice', { id: 'superadmin:billing_invoices:create-error' });
      });
  }, [showToast]);

  const handleRunAutoInvoice = () => {
    const autoInv: SuperadminBillingInvoiceSample = {
      id: `INV-2026-${1000 + invoices.length + 1}`,
      tenant: 'Takshashila Study Hall',
      legalName: 'Takshashila Learning Foundation',
      billingAddress: '77 Heritage Circle, Patna, Bihar',
      cityStatePin: 'Patna, Bihar - 800001',
      date: '22 Nov, 2026',
      dueDate: '02 Dec, 2026',
      amount: 4999,
      subtotal: 4236.44,
      cgst: 0,
      sgst: 0,
      igst: 762.56,
      status: 'Pending',
      method: 'UPI',
      gateway: 'Razorpay',
      gst: '10AAATT9876K1Z1',
      phone: '+91 94310 99881',
      email: 'accounts@takshashila.in',
      planName: 'Professional Plan (Monthly Recurring)',
      billingCycle: 'Monthly',
      items: [{ description: 'Monthly SaaS Recurring Subscription', quantity: 1, rate: 4236.44, amount: 4236.44, sacCode: '998313' }],
    };
    setInvoices((prev) => [autoInv, ...prev]);
    void createBillingInvoice(toCreateInvoicePayload(autoInv), createIdempotencyKey())
      .then((res) => {
        if (!res.success) {
          throw new Error(res.message || 'Failed to persist auto-generated invoice');
        }
        showToast(`⚡ Generated recurring billing cycle invoice ${autoInv.id} for Takshashila Study Hall`);
      })
      .catch((err) => {
        setInvoices((prev) => prev.filter((item) => item.id !== autoInv.id));
        toast.error(err instanceof Error ? err.message : 'Failed to persist auto-generated invoice', { id: 'superadmin:billing_invoices:auto-invoice-error' });
      });
  };

  const handleTabChange = (tab: BillingTab) => {
    setActiveTab(tab);
    router.replace(`${SUPERADMIN_BILLING_INVOICES_ROUTES.SUPERADMIN_BILLING_INVOICES_URLS.PAGE}?tab=${tab}`);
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
      <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-50/80 dark:from-indigo-950/80 via-white dark:via-[#0a0d24] to-slate-50 dark:to-[#060810] p-5 sm:p-6 shadow-xl backdrop-blur-md">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-400 shadow-inner">
                <Receipt size={24} aria-hidden="true" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                Billing, Invoices & Payment Engine
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 motion-safe:animate-pulse" /> SAC 998313 GST Ready
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              Multi-tenant recurring invoice generation, UPI/Card/Netbanking gateway settlement, automated dunning, and GST compliance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleRunAutoInvoice} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 text-xs font-semibold cursor-pointer">
              <Zap size={13} /> <span>Run Auto-Invoice Job</span>
            </button>
            <button type="button" onClick={() => setIsCreateOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 text-white text-xs font-bold shadow-md cursor-pointer">
              <Plus size={14} /> <span>Create Invoice</span>
            </button>
            <button type="button" onClick={() => setIsFailureRulesOpen(true)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 text-xs font-semibold cursor-pointer">
              <ShieldAlert size={13} /> <span>Failure Rules</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 mt-6 pt-4 border-t border-indigo-500/20 overflow-x-auto pb-1 text-xs font-semibold">
          {[
            { id: 'invoices', label: 'Tax Invoices & Billing', icon: Receipt },
            { id: 'transactions', label: 'Transactions & Ledger', icon: CreditCard },
            { id: 'reports', label: 'Outstanding & Revenue', icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id as BillingTab)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl motion-safe:transition-all cursor-pointer whitespace-nowrap ${
                  active ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-200 hover:bg-indigo-950/40'
                }`}
              >
                <Icon size={14} /> <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Cost Protection Banner */}
      <div className="flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-medium text-indigo-700 dark:text-indigo-300">
        <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
        <span><strong>Platform Billing Cost Protection:</strong> Automated 1x recurring invoices are generated by billing engine. Manual re-sends and payment reminders use Free WhatsApp Web / Email Client (Zero API Cost).</span>
      </div>

      {/* Tab Panels */}
      {activeTab === 'invoices' && (
        <div className="space-y-6">
          <SuperadminBillingInvoicesKpiCards />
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

      {activeTab === 'transactions' && <SuperadminBillingTransactionsLedger />}
      {activeTab === 'reports' && <SuperadminBillingOutstandingRevenueReports />}

      <SuperadminBillingCreateInvoiceModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} onCreate={handleCreateInvoice} nextInvoiceSequence={invoices.length + 1} />
      <SuperadminBillingInvoiceDetailModal invoice={selectedInvoice} isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)} />
      <SuperadminPaymentFailureRulesModal isOpen={isFailureRulesOpen} onClose={() => setIsFailureRulesOpen(false)} />
      {creditNoteInvoice && (
        <SuperadminBillingCreditNoteModal
          invoice={creditNoteInvoice}
          onClose={() => setCreditNoteInvoice(null)}
          onCreditNoteIssued={(cnId, amt, rsn) => {
            void issueCreditNote(
              { invoiceId: creditNoteInvoice.id, creditAmount: Math.max(1, Number(amt) || 1), reason: (rsn && rsn.trim().length >= 3 ? rsn.trim() : 'Billing adjustment credit note') },
              createIdempotencyKey(),
            )
              .then((res) => {
                if (!res.success) {
                  throw new Error(res.message || 'Failed to issue credit note');
                }
                showToast(`Issued Credit Note ${cnId} for ₹${amt.toLocaleString('en-IN')} (${rsn})`);
              })
              .catch((err) => {
                toast.error(err instanceof Error ? err.message : 'Failed to issue credit note', { id: 'superadmin:billing_invoices:credit-note-error' });
              });
          }}
        />
      )}
    </div>
  );
}
