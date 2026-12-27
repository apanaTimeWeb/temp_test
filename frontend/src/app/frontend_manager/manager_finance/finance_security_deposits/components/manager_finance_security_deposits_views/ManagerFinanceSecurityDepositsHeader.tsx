'use client';

import { Download, PlusCircle, Printer } from 'lucide-react';

interface ManagerFinanceSecurityDepositsHeaderProps {
  title: string;
  subtitle: string;
  onCollectDeposit?: () => void;
  onExportCsv: () => void;
  onPrint: () => void;
}

export default function ManagerFinanceSecurityDepositsHeader({
  title,
  subtitle,
  onCollectDeposit,
  onExportCsv,
  onPrint,
}: ManagerFinanceSecurityDepositsHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-4 flex-wrap">
      <div>
        <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
          <h1 className="fin-page-title">{title}</h1>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
            <span className="w-2 h-2 rounded-full bg-success motion-safe:animate-pulse" />
            Active Deposits Desk
          </span>
        </div>
        <p className="fin-page-subtitle">{subtitle}</p>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {onCollectDeposit && (
          <button
            type="button"
            data-testid="manager-finance-collect-deposit-open-btn"
            onClick={onCollectDeposit}
            className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-primary hover:opacity-90 text-on-primary shadow-sm cursor-pointer motion-safe:transition-all focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
          >
            <PlusCircle size={14} aria-hidden="true" />
            <span>Collect Deposit</span>
          </button>
        )}
        <button
          type="button"
          onClick={onExportCsv}
          className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover text-text-primary border border-border shadow-sm cursor-pointer motion-safe:transition-all focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
          title="Export filtered security deposits to CSV spreadsheet"
        >
          <Download size={13} className="text-text-secondary" />
          <span>Export CSV</span>
        </button>
        <button
          type="button"
          onClick={onPrint}
          className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover text-text-primary border border-border shadow-sm cursor-pointer motion-safe:transition-all focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
          title="Print or Save as PDF"
        >
          <Printer size={13} className="text-text-secondary" />
          <span>Print / PDF</span>
        </button>
      </div>
    </div>
  );
}
