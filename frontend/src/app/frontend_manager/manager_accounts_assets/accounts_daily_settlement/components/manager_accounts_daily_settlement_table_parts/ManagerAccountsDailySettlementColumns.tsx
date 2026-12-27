'use client';
// RESPONSIBILITY: Builds column definitions for the daily settlement table with semantic tokens, variance status support, and accessible row actions.

import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import type {
  NativeCellParams,
  NativeColumn,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_table_parts/ManagerAccountsDailySettlementNativeTable';
import { displayValue } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDisplayValue';
import { AlertTriangle, CheckCircle2, Clock, Eye } from 'lucide-react';

interface CreateDailySettlementColumnsOptions {
  labels: {
    shift: string;
    opening: string;
    cash: string;
    upi: string;
    expenses: string;
    closing: string;
    settledBy: string;
    status: string;
    completed: string;
    pending: string;
    variance: string;
    action: string;
    settleShift: string;
    verified: string;
    settleShiftTitle: (shift: string) => string;
    viewAuditTitle: (shift: string) => string;
    viewAuditAria: (shift: string) => string;
  };
  formatCurrency: (val: number, currencyCode?: string) => string;
  onSettleShift: (shiftName: string) => void;
  onViewDetails?: (entry: Entry) => void;
}

export function createManagerAccountsDailySettlementColumns({
  labels,
  formatCurrency,
  onSettleShift,
  onViewDetails,
}: CreateDailySettlementColumnsOptions): NativeColumn<Entry>[] {
  return [
    {
      field: 'shift',
      headerName: labels.shift,
      mobilePrimary: true,
      cellRenderer: (p: NativeCellParams<Entry>) => (
        <span className="font-bold text-text-primary text-xs">{displayValue(p.value)}</span>
      ),
    },
    {
      field: 'openingBalance',
      headerName: labels.opening,
      align: 'right',
      cellRenderer: (p: NativeCellParams<Entry>) => (
        <span className="text-text-secondary text-xs font-mono">
          {p.data?.currency ? formatCurrency(Number(p.value ?? 0), p.data.currency) : '—'}
        </span>
      ),
    },
    {
      field: 'cashCollected',
      headerName: labels.cash,
      align: 'right',
      cellRenderer: (p: NativeCellParams<Entry>) => (
        <span className="text-success-text font-bold text-xs font-mono">
          {p.data?.currency ? formatCurrency(Number(p.value ?? 0), p.data.currency) : '—'}
        </span>
      ),
    },
    {
      field: 'upiCollected',
      headerName: labels.upi,
      align: 'right',
      cellRenderer: (p: NativeCellParams<Entry>) => (
        <span className="text-info-text font-bold text-xs font-mono">
          {p.data?.currency ? formatCurrency(Number(p.value ?? 0), p.data.currency) : '—'}
        </span>
      ),
    },
    {
      field: 'expenses',
      headerName: labels.expenses,
      align: 'right',
      cellRenderer: (p: NativeCellParams<Entry>) => (
        <span className="text-danger-text font-bold text-xs font-mono">
          {p.data?.currency ? formatCurrency(Number(p.value ?? 0), p.data.currency) : '—'}
        </span>
      ),
    },
    {
      field: 'closingBalance',
      headerName: labels.closing,
      align: 'right',
      cellRenderer: (p: NativeCellParams<Entry>) => (
        <span className="text-text-primary font-bold text-xs font-mono">
          {p.data?.currency ? formatCurrency(Number(p.value ?? 0), p.data.currency) : '—'}
        </span>
      ),
    },
    {
      field: 'settledBy',
      headerName: labels.settledBy,
      cellRenderer: (p: NativeCellParams<Entry>) => {
        const val = typeof p.value === 'string' ? p.value.trim() : '';
        const isMissing = !val || val === '—' || val === '-';
        return (
          <span className={isMissing ? 'text-text-secondary italic text-xs' : 'text-text-secondary text-xs font-medium'}>
            {isMissing ? '—' : val}
          </span>
        );
      },
    },
    {
      field: 'status',
      headerName: labels.status,
      mobileStatus: true,
      cellRenderer: (p: NativeCellParams<Entry>) => {
        const status = p.value;
        if (status === 'settled') {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
              <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
              <span>{labels.completed}</span>
            </span>
          );
        }
        if (status === 'variance') {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-danger">
              <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
              <span>{labels.variance}</span>
            </span>
          );
        }
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning">
            <Clock size={18} strokeWidth={2} aria-hidden="true" />
            <span>{labels.pending}</span>
          </span>
        );
      },
    },
    {
      field: 'actions',
      headerName: labels.action,
      sortable: false,
      align: 'right',
      mobileAction: true,
      cellRenderer: (params: NativeCellParams<Entry>) => {
        const entry = params.data;
        if (!entry) return null;
        const canSettle = entry.status === 'pending' || entry.status === 'variance';

        return (
          <div className="flex justify-end items-center gap-2">
            {onViewDetails && (
              <button
                type="button"
                onClick={() => onViewDetails(entry)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-info-text hover:bg-info-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
                title={labels.viewAuditTitle(entry.shift)}
                aria-label={labels.viewAuditAria(entry.shift)}
              >
                <Eye size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            )}

            {canSettle ? (
              <button
                type="button"
                onClick={() => onSettleShift(entry.shift)}
                className="inline-flex min-h-11 items-center px-3 py-1.5 rounded-lg bg-success hover:opacity-90 text-on-success text-xs font-semibold shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors whitespace-nowrap"
                title={labels.settleShiftTitle(entry.shift)}
              >
                {labels.settleShift}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-success-text font-semibold px-2.5 py-1 rounded-full bg-success-bg border border-success whitespace-nowrap">
                <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
                <span>{labels.verified}</span>
              </span>
            )}
          </div>
        );
      },
    },
  ];
}

export default createManagerAccountsDailySettlementColumns;
