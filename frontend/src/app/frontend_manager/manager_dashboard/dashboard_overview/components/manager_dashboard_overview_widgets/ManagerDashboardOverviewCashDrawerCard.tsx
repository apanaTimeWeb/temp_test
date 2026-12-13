'use client';

import type { ManagerDashboardOverviewCashDrawerCardProps } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewComponentTypes';
import { formatManagerDashboardOverviewCurrency } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/ManagerDashboardOverviewCurrency';
import { AlertCircle, ArrowUpRight, CheckCircle2, QrCode, Wallet } from 'lucide-react';
import Link from 'next/link';

export function ManagerDashboardOverviewCashDrawerCard({
  cashInDrawer = 4200,
  digitalCollections = 18500,
  totalCollections = 22700,
  settlementStatus = 'pending',
  timeRangeLabel,
}: ManagerDashboardOverviewCashDrawerCardProps) {
  return (
    <section
      aria-labelledby="manager-cash-drawer-heading"
      className="mgr-cash-drawer-surface group relative overflow-hidden rounded-2xl border border-success/30 p-5 sm:p-6 shadow-lg motion-safe:transition-all flex flex-col justify-between h-full hover:border-success/50"
    >
      {/* Decorative background sparkline */}
      <svg aria-hidden="true" className="text-success absolute bottom-0 right-0 w-36 h-20 opacity-15 group-hover:opacity-25 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
        <path d="M0,32 Q25,12 55,26 T105,10 T150,5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div>
        {/* Card Header */}
        <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-success/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-success/15 border border-success/30 text-success flex items-center justify-center font-bold shrink-0 shadow-xs">
              <Wallet size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="manager-cash-drawer-heading" className="text-base sm:text-lg font-bold text-primary">
                  Today's Cash Drawer
                </h2>
                {timeRangeLabel && (
                  <span className="text-micro font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-success/15 text-success border border-success/30">
                    [{timeRangeLabel}]
                  </span>
                )}
              </div>
              <p className="text-xs text-secondary">Register #1 • Counter Balance</p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
              settlementStatus === 'verified'
                ? 'bg-success/15 text-success border-success/30'
                : 'bg-warning/15 text-warning border-warning/30'
            }`}
          >
            {settlementStatus === 'verified' ? (
              <>
                <CheckCircle2 size={13} />
                <span>Reconciled</span>
              </>
            ) : (
              <>
                <AlertCircle size={13} />
                <span>Pending Handover</span>
              </>
            )}
          </span>
        </div>

        {/* Counter Breakdown Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div className="p-3.5 rounded-xl bg-success/10 border border-success/30 shadow-xs">
            <div className="flex items-center justify-between text-success mb-1">
              <span className="text-xs font-medium">Physical Cash</span>
              <Wallet size={14} className="text-success" />
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-primary tracking-tight">
              {formatManagerDashboardOverviewCurrency(cashInDrawer)}
            </div>
            <p className="text-micro text-success/80 mt-0.5">In register drawer</p>
          </div>

          <div className="p-3.5 rounded-xl bg-info/10 border border-info/30 shadow-xs">
            <div className="flex items-center justify-between text-info mb-1">
              <span className="text-xs font-medium">UPI & Online</span>
              <QrCode size={14} className="text-info" />
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-primary tracking-tight">
              {formatManagerDashboardOverviewCurrency(digitalCollections)}
            </div>
            <p className="text-micro text-info/80 mt-0.5">Instant gateway inflow</p>
          </div>
        </div>

        {/* Total Aggregate */}
        <div className="p-3 rounded-xl bg-warning/10 border border-warning/30 flex items-center justify-between text-xs mb-4">
          <span className="font-semibold text-warning">Total Inflow Recorded:</span>
          <span className="font-extrabold text-warning text-sm">
            {formatManagerDashboardOverviewCurrency(totalCollections)}
          </span>
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 border-t border-success/20 flex items-center justify-between gap-2.5 flex-wrap">
        <span className="text-xs text-secondary">Register closing & cash handover</span>
        <Link
          href="/frontend_manager/manager_accounts_assets/accounts_daily_settlement"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-success/40 bg-success/15 text-xs font-bold text-success hover:bg-success/25 motion-safe:transition-all cursor-pointer shadow-xs"
        >
          <span>Open Daily Settlement</span>
          <ArrowUpRight size={13} />
        </Link>
      </div>
    </section>
  );
}

