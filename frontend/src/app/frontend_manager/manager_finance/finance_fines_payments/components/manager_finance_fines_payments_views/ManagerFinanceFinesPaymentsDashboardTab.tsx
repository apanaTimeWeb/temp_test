'use client';

import type { ManagerFinanceFinesPaymentModeTotals } from '@/app/frontend_manager/manager_finance/finance_fines_payments/schemas/ManagerFinanceFinesPaymentsApiSchema';
import { ArrowRight, CreditCard, LucideIcon, TrendingUp } from 'lucide-react';

export interface DashboardKpiItem {
  id: string;
  labelKey: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
  color: string;
  bg: string;
  targetTab: string;
  filterType: string;
}

export interface ManagerFinanceFinesPaymentsDashboardTabProps {
  overviewTitle: string;
  timeHorizonSubtitle: string;
  timeHorizonLabel: string;
  kpis: DashboardKpiItem[];
  getKpiLabel: (key: string) => string;
  onSelectKpi: (targetTab: string, filterType: string) => void;
  receipts?: Array<{ mode: string; amount: number }>;
  paymentModeTotals?: ManagerFinanceFinesPaymentModeTotals | null;
}

export default function ManagerFinanceFinesPaymentsDashboardTab({
  overviewTitle,
  timeHorizonSubtitle,
  timeHorizonLabel,
  kpis,
  getKpiLabel,
  onSelectKpi,
  receipts = [],
  paymentModeTotals = null,
}: ManagerFinanceFinesPaymentsDashboardTabProps) {
  const totalAmount = paymentModeTotals
    ? Math.max(0, Number(paymentModeTotals.totalMinor) || 0)
    : receipts.reduce((sum, r) => sum + Math.max(0, Number(r.amount) || 0), 0);
  const upiAmount = paymentModeTotals
    ? Math.max(0, Number(paymentModeTotals.upiMinor) || 0)
    : receipts
        .filter((r) => /upi|qr/i.test(String(r.mode ?? '')))
        .reduce((sum, r) => sum + Math.max(0, Number(r.amount) || 0), 0);
  const cashAmount = paymentModeTotals
    ? Math.max(0, Number(paymentModeTotals.cashMinor) || 0)
    : receipts
        .filter((r) => /cash/i.test(String(r.mode ?? '')))
        .reduce((sum, r) => sum + Math.max(0, Number(r.amount) || 0), 0);
  const otherAmount = paymentModeTotals
    ? Math.max(0, Number(paymentModeTotals.cardBankMinor) || 0)
    : Math.max(0, totalAmount - upiAmount - cashAmount);
  const liveReceiptCount = paymentModeTotals ? Math.max(0, Number(paymentModeTotals.receiptCount) || 0) : receipts.length;
  const toPct = (part: number) => (totalAmount > 0 ? Math.round((part / totalAmount) * 100) : 0);
  const upiPct = toPct(upiAmount);
  const cashPct = toPct(cashAmount);
  const cardBankPct = totalAmount > 0 ? Math.max(0, 100 - upiPct - cashPct) : 0;
  const pctLabel = (pct: number, suffix: string) => (totalAmount > 0 ? `${pct}% (${suffix})` : '—');

  const getVariantConfig = (id: string) => {
    switch (id) {
      case 'todaysCollection':
        return { label: 'Realized', variant: 'emerald' };
      case 'totalPending':
        return { label: 'Unsettled Dues', variant: 'rose' };
      case 'overdueFines':
        return { label: 'Critical Follow-up', variant: 'amber' };
      case 'lostBookCharges':
        return { label: 'Key / ID Replacement', variant: 'sky' };
      case 'damageCharges':
        return { label: 'Property Restitution', variant: 'purple' };
      default:
        return { label: timeHorizonLabel, variant: 'sky' };
    }
  };

  return (
    <div className="space-y-6 motion-safe:transition-all motion-safe:duration-base">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="text-xl font-bold text-text-primary">{overviewTitle}</h2>
          <p className="text-xs text-text-secondary mt-0.5">{timeHorizonSubtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((kpi) => {
          const { label, variant } = getVariantConfig(kpi.id);
          return (
            <button
              key={kpi.labelKey}
              type="button"
              onClick={() => onSelectKpi(kpi.targetTab, kpi.filterType)}
              className={`fin-fines-kpi-card fin-fines-kpi-card--${variant} group relative overflow-hidden p-5 rounded-2xl border motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:shadow-xl text-left cursor-pointer flex flex-col justify-between`}
            >
              <svg
                aria-hidden="true"
                className="fin-fines-kpi-spark absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none"
                viewBox="0 0 150 45"
              >
                <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              <div className="relative z-10 w-full">
                <div className="flex justify-between items-start mb-3">
                  <div className="fin-fines-kpi-icon p-2.5 rounded-xl border motion-safe:transition-transform group-hover:scale-110 shadow-sm">
                    <kpi.icon size={20} />
                  </div>
                  <span className="text-xs text-text-secondary group-hover:text-text-primary font-semibold flex items-center gap-1 group-hover:translate-x-0.5 motion-safe:transition-all">
                    View list <ArrowRight size={13} />
                  </span>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      {getKpiLabel(kpi.labelKey)}
                    </p>
                    <span className="fin-fines-kpi-chip text-xs font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border">
                      {label}
                    </span>
                  </div>
                  <h3 className="fin-fines-kpi-val text-2xl sm:text-3xl font-extrabold tracking-tight font-sans">{kpi.value}</h3>
                  <p className="text-xs text-text-secondary mt-1">
                    {kpi.subtitle} ({timeHorizonLabel})
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
        <div className="p-5 rounded-2xl border border-border bg-card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <CreditCard size={16} className="text-text-primary" />
              Payment Method Realization
            </h3>
            <span className="text-xs text-text-secondary font-medium">Digital vs Cash</span>
          </div>
          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-text-primary">UPI / QR Code</span>
                <span className="text-success-text">{pctLabel(upiPct, 'Instant')}</span>
              </div>
              <progress
                value={upiPct}
                max={100}
                aria-label="UPI or QR Code share"
                className="block w-full h-2 rounded-full overflow-hidden accent-success bg-surface-highlight"
              />
            </div>
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-text-primary">Cash Counter</span>
                <span className="text-warning-text">{pctLabel(cashPct, 'Physical Vault')}</span>
              </div>
              <progress
                value={cashPct}
                max={100}
                aria-label="Cash Counter share"
                className="block w-full h-2 rounded-full overflow-hidden accent-warning bg-surface-highlight"
              />
            </div>
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-text-primary">Debit / Credit Card &amp; Bank</span>
                <span className="text-text-primary">{otherAmount > 0 ? pctLabel(cardBankPct, 'POS / NetBanking') : '—'}</span>
              </div>
              <progress
                value={cardBankPct}
                max={100}
                aria-label="Card and Bank share"
                className="block w-full h-2 rounded-full overflow-hidden accent-primary bg-surface-highlight"
              />
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-border bg-card flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 mb-2">
              <TrendingUp size={16} className="text-text-primary" />
              Audit &amp; Settlement Status
            </h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              All fine receipts and late penalties generated across the branch are balanced automatically against the daily settlement vault during daily closing reconciliation.
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
            <span className="text-text-secondary font-medium">Payment Mix Coverage:</span>
            <span className={`px-2.5 py-1 rounded-full font-bold border border-border ${totalAmount > 0 ? 'bg-success-bg text-success-text' : 'bg-surface-highlight text-text-secondary'}`}>
              {totalAmount > 0 ? `${liveReceiptCount} Live Receipts` : 'No Receipts Yet'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
