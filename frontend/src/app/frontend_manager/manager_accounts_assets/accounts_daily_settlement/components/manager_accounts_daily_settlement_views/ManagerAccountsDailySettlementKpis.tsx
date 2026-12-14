'use client';
import '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_styles/ManagerAccountsDailySettlementStyles.css';
import { Coins, QrCode, Scale, TrendingDown } from 'lucide-react';

interface ManagerAccountsDailySettlementKpisProps {
  totalCash: number;
  totalUpi: number;
  totalExp: number;
  netSurplus: number;
  dateScopeLabel: string;
  formatCurrency: (val: number) => string;
  labels: {
    cashCollected: string;
    upiCollected: string;
    expenses: string;
    net: string;
  };
}

export function ManagerAccountsDailySettlementKpis({
  totalCash,
  totalUpi,
  totalExp,
  netSurplus,
  dateScopeLabel,
  formatCurrency,
  labels,
}: ManagerAccountsDailySettlementKpisProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Cash Collected */}
      <div className="group relative overflow-hidden rounded-2xl border border-success mds-kpi-emerald p-5 shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-success hover:shadow-xl cursor-default select-none flex flex-col justify-between">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none text-success dark:text-success" viewBox="0 0 150 45">
          <path d="M0,34 Q25,18 55,20 T105,8 T150,14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-success dark:text-success uppercase tracking-wider">
              {labels.cashCollected}
            </span>
            <div className="w-10 h-10 rounded-xl bg-success text-success dark:text-success border border-success flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-xs">
              <Coins size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-success dark:text-success font-mono">
                {formatCurrency(totalCash)}
              </div>
              <span className="text-micro font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-success text-success dark:text-success border border-success">
                [{dateScopeLabel}]
              </span>
            </div>
            <p className="mt-1 text-xs text-success dark:text-success">Physical cash drawer total ({dateScopeLabel})</p>
          </div>
        </div>
      </div>

      {/* UPI Collected */}
      <div className="group relative overflow-hidden rounded-2xl border border-info mds-kpi-cyan p-5 shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-info hover:shadow-xl cursor-default select-none flex flex-col justify-between">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none text-info-text" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-info-text uppercase tracking-wider">
              {labels.upiCollected}
            </span>
            <div className="w-10 h-10 rounded-xl bg-info-bg text-info-text border border-info flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-xs">
              <QrCode size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-info-text font-mono">
                {formatCurrency(totalUpi)}
              </div>
              <span className="text-micro font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-info-bg text-info-text border border-info">
                [{dateScopeLabel}]
              </span>
            </div>
            <p className="mt-1 text-xs text-info-text">Direct bank / QR settlements ({dateScopeLabel})</p>
          </div>
        </div>
      </div>

      {/* Expenses Disbursed */}
      <div className="group relative overflow-hidden rounded-2xl border border-danger mds-kpi-rose p-5 shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-danger hover:shadow-xl cursor-default select-none flex flex-col justify-between">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none text-danger dark:text-danger" viewBox="0 0 150 45">
          <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-danger dark:text-danger uppercase tracking-wider">
              {labels.expenses}
            </span>
            <div className="w-10 h-10 rounded-xl bg-danger text-danger dark:text-danger border border-danger flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-xs">
              <TrendingDown size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-danger dark:text-danger font-mono">
                {formatCurrency(totalExp)}
              </div>
              <span className="text-micro font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-danger text-danger dark:text-danger border border-danger">
                [{dateScopeLabel}]
              </span>
            </div>
            <p className="mt-1 text-xs text-text-secondary dark:text-text-secondary">Petty cash paid from counter ({dateScopeLabel})</p>
          </div>
        </div>
      </div>

      {/* Net Shift Surplus */}
      <div className="group relative overflow-hidden rounded-2xl border border-warning mds-kpi-amber p-5 shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-warning hover:shadow-xl cursor-default select-none flex flex-col justify-between">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none text-warning dark:text-warning" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-warning dark:text-warning uppercase tracking-wider">
              {labels.net}
            </span>
            <div className="w-10 h-10 rounded-xl bg-warning text-warning dark:text-warning border border-warning flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-xs">
              <Scale size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-warning dark:text-warning font-mono">
                {formatCurrency(netSurplus)}
              </div>
              <span className="text-micro font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-warning text-warning dark:text-warning border border-warning">
                [{dateScopeLabel}]
              </span>
            </div>
            <p className="mt-1 text-xs text-text-secondary dark:text-text-secondary">Net realized vault closing balance ({dateScopeLabel})</p>
          </div>
        </div>
      </div>
    </div>
  );
}

