'use client';

import type { ManagerReceiptRecord } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage';
import type { NativeCellParams, NativeColumn } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_table_parts/ManagerFinanceFinesPaymentsNativeTable';
import { Eye, Mail, MessageSquare, Printer, Smartphone, UserCheck } from 'lucide-react';

export interface UseTableColumnsParams {
  formatCurrency: (amount: number) => string;
  translateFineType?: (val: unknown) => string;
  translatePaymentMode: (val: unknown) => string;
  tManagerUi: (k: string) => string;
  onSelectReceipt: (r: ManagerReceiptRecord) => void;
  onPrintReceipt: (r: ManagerReceiptRecord) => void;
  onShareWhatsApp: (r: ManagerReceiptRecord) => void;
  onShareEmail: (r: ManagerReceiptRecord) => void;
  onShareSms: (r: ManagerReceiptRecord) => void;
}

export function buildPendingCols(
  formatCurrency: (amount: number) => string,
  translateFineType: (val: unknown) => string,
  tManagerUi: (k: string) => string,
  onAddToRenewal?: (fine: { id: string; member: string; amount: number }) => void,
  renewalAddedIds: Set<string> = new Set(),
  onCollectFine?: (fine: { id: string; member: string; amount: number }) => void,
  onWaiveFine?: (fine: { id: string; member: string; amount: number }) => void,
  isMutating = false,
): NativeColumn[] {
  return [
    {
      field: 'id',
      headerName: tManagerUi('fine_id'),
      width: 120,
      cellRenderer: (p: NativeCellParams) => {
        const raw = String(p.value ?? '');
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw);
        return (
          <span className="font-mono text-xs font-semibold text-text-primary" title={raw}>
            {isUuid ? `FN-${raw.slice(0, 8).toUpperCase()}` : (raw || '—')}
          </span>
        );
      },
    },
    { field: 'member', headerName: tManagerUi('member_6853c9'), flex: 1 },
    { field: 'type', headerName: tManagerUi('type'), flex: 1, valueFormatter: (p) => translateFineType(p.value) },
    { field: 'amount', headerName: tManagerUi('amount_43dc85'), width: 110, valueFormatter: (p: NativeCellParams) => formatCurrency(Number(p.value ?? 0)) },
    { field: 'date', headerName: tManagerUi('date'), width: 130 },
    {
      field: 'status',
      headerName: tManagerUi('status'),
      width: 140,
      cellRenderer: (p: NativeCellParams) => {
        const isPending = p.value === 'Pending';
        const label = isPending ? tManagerUi('status_pending') : p.value === 'Partially Paid' ? tManagerUi('status_partially_paid') : String(p.value ?? '');
        return (
          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
            isPending
              ? 'bg-danger-bg text-danger border-danger'
              : 'bg-warning-bg text-warning border-warning'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isPending ? 'bg-danger' : 'bg-warning'}`} />
            {label}
          </span>
        );
      },
    },
    {
      headerName: 'Renewal Bill Action',
      width: 310,
      sortable: false,
      cellRenderer: (p: NativeCellParams) => {
        const row = p.data as { id: string; member: string; amount: number };
        const isAdded = renewalAddedIds.has(row.id);
        return (
          <div className="flex items-center gap-1.5 h-full flex-wrap">
            {onCollectFine && (
              <button
                type="button"
                disabled={isMutating}
                data-testid={`collect-fine-btn-${row.id}`}
                onClick={() => onCollectFine(row)}
                className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg bg-success-bg text-success border border-success hover:bg-success hover:text-on-success motion-safe:transition-colors cursor-pointer disabled:opacity-50"
                title={`Collect fine ${formatCurrency(row.amount)} from ${row.member}`}
              >
                Collect
              </button>
            )}
            {onWaiveFine && (
              <button
                type="button"
                disabled={isMutating}
                data-testid={`waive-fine-btn-${row.id}`}
                onClick={() => onWaiveFine(row)}
                className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg bg-warning-bg text-warning border border-warning hover:opacity-90 motion-safe:transition-colors cursor-pointer disabled:opacity-50"
                title={`Waive fine for ${row.member}`}
              >
                Waive
              </button>
            )}
            {isAdded ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-success bg-success-bg border border-success px-2.5 py-0.5 rounded-md">
                ✓ Added to Next Renewal
              </span>
            ) : (
              <button
                type="button"
                data-testid={`add-to-renewal-btn-${row.id}`}
                onClick={() => onAddToRenewal && onAddToRenewal(row)}
                className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg bg-primary-subtle text-text-primary hover:opacity-90 border border-border motion-safe:transition-colors cursor-pointer"
                title={`Auto-add fine to next renewal bill for ${row.member}`}
              >
                + Add to Next Renewal
              </button>
            )}
          </div>
        );
      },
    },
  ];
}

export function buildHistoryCols(
  formatCurrency: (amount: number) => string,
  translateFineType: (val: unknown) => string,
  translatePaymentMode: (val: unknown) => string,
  tManagerUi: (k: string) => string
): NativeColumn[] {
  return [
    { field: 'receipt', headerName: tManagerUi('receipt_097d66'), width: 130 },
    { field: 'member', headerName: tManagerUi('member_6853c9'), flex: 1 },
    { field: 'type', headerName: tManagerUi('fine_type'), flex: 1, valueFormatter: (p) => translateFineType(p.value) },
    { field: 'amount', headerName: tManagerUi('amount_43dc85'), width: 120, cellClass: 'text-success font-bold', valueFormatter: (p: NativeCellParams) => formatCurrency(Number(p.value ?? 0)) },
    {
      field: 'mode',
      headerName: tManagerUi('mode'),
      width: 120,
      cellRenderer: (p: NativeCellParams) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-info-bg text-info border border-info">
          {translatePaymentMode(p.value)}
        </span>
      ),
    },
    { field: 'date', headerName: tManagerUi('date_time_853aab'), width: 160 },
    { field: 'collectedBy', headerName: tManagerUi('collected_by_898bb0'), width: 140 },
  ];
}

export function buildReceiptsCols({
  formatCurrency,
  translatePaymentMode,
  tManagerUi,
  onSelectReceipt,
  onPrintReceipt,
  onShareWhatsApp,
  onShareEmail,
  onShareSms,
}: UseTableColumnsParams): NativeColumn[] {
  return [
    { field: 'txnId', headerName: 'Transaction ID', width: 140, cellRenderer: (p: NativeCellParams) => <span className="font-mono text-xs font-semibold text-text-primary">{String(p.value ?? '—')}</span> },
    { field: 'receiptNumber', headerName: tManagerUi('receipt_097d66'), width: 130, cellRenderer: (p: NativeCellParams) => <span className="text-xs font-semibold">{String(p.value ?? '—')}</span> },
    { field: 'member', headerName: tManagerUi('member_6853c9'), flex: 1, minWidth: 160 },
    { field: 'plan', headerName: 'Plan', flex: 1, minWidth: 150, cellRenderer: (p: NativeCellParams) => <span className="fin-badge fin-badge--neutral text-xs">{String(p.value ?? '—')}</span> },
    { field: 'lateFee', headerName: 'Late Fee', width: 110, cellRenderer: (p: NativeCellParams) => <span className={Number(p.value ?? 0) > 0 ? 'text-warning font-bold text-xs' : 'text-text-secondary text-xs'}>{formatCurrency(Number(p.value ?? 0))}</span> },
    { field: 'amount', headerName: tManagerUi('amount_43dc85'), width: 120, cellClass: 'text-success font-bold', cellRenderer: (p: NativeCellParams) => <span className="text-success font-bold text-xs">{formatCurrency(Number(p.value ?? 0))}</span> },
    {
      field: 'mode',
      headerName: tManagerUi('mode'),
      width: 100,
      cellRenderer: (p: NativeCellParams) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-info-bg text-info border border-info">
          {translatePaymentMode(p.value)}
        </span>
      ),
    },
    { field: 'date', headerName: tManagerUi('date_time_853aab'), width: 140, cellRenderer: (p: NativeCellParams) => <span className="text-xs text-text-secondary">{String(p.value ?? '—')}</span> },
    { field: 'collectedBy', headerName: 'Collected By', width: 150, cellRenderer: (p: NativeCellParams) => <span className="text-xs font-medium text-text-primary flex items-center gap-1.5"><UserCheck size={13} className="text-text-secondary" />{String(p.value || '—')}</span> },
    {
      field: 'status',
      headerName: tManagerUi('status'),
      width: 110,
      cellRenderer: (p: NativeCellParams) => (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success border border-success">
          <span className="w-1.5 h-1.5 rounded-full bg-success" />
          {String(p.value ?? 'Completed')}
        </span>
      ),
    },
    {
      headerName: tManagerUi('actions'),
      width: 260,
      sortable: false,
      cellRenderer: (p: NativeCellParams) => {
        const row = p.data as ManagerReceiptRecord;
        return (
          <div className="flex items-center gap-1 h-full">
            <button
              type="button"
              onClick={() => onSelectReceipt(row)}
              aria-label="View Receipt Details"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-border bg-card hover:bg-primary hover:text-on-primary hover:border-primary text-text-secondary motion-safe:transition-all cursor-pointer shadow-2xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              title="View Receipt Details"
            >
              <Eye size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onPrintReceipt(row)}
              aria-label="Print Receipt"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-border bg-card hover:bg-surface-hover hover:text-text-primary hover:border-primary text-text-secondary motion-safe:transition-all cursor-pointer shadow-2xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              title="Print Receipt"
            >
              <Printer size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onShareWhatsApp(row)}
              aria-label="Share via WhatsApp"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-success bg-success-bg hover:bg-success hover:text-on-success hover:border-success text-success motion-safe:transition-all cursor-pointer shadow-2xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              title="Share via WhatsApp"
            >
              <MessageSquare size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onShareEmail(row)}
              aria-label="Share via Email"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-primary bg-primary-subtle hover:bg-accent hover:text-on-primary hover:border-primary text-primary-text motion-safe:transition-all cursor-pointer shadow-2xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              title="Share via Email"
            >
              <Mail size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onShareSms(row)}
              aria-label="Share via SMS"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-info bg-info-bg hover:bg-info hover:text-on-info hover:border-info text-info motion-safe:transition-all cursor-pointer shadow-2xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              title="Share via SMS"
            >
              <Smartphone size={14} aria-hidden="true" />
            </button>
          </div>
        );
      },
    },
  ];
}

