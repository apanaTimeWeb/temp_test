'use client';
// RESPONSIBILITY: Mobile card-stack (<768px) representation for daily settlement audit rows with dynamic locale formatting.

import type { DailySettlementRecord } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import {
  formatPaiseToRupees,
  formatSettlementDate,
  isSafeSettlementHttpUrl,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';
import { printDailySettlementVoucher } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/adminAccountsDailySettlementPrintVoucher';
import { displayValue } from '@/lib/display_value';
import { AlertTriangle, Check, Clock, ExternalLink, Eye, Printer, ShieldAlert } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

const KNOWN_DISCREPANCY_REASONS = new Set([
  'CASH_SHORTAGE',
  'MISSING_SLIP',
  'UNAUTHORIZED_EXPENSE',
  'RECORD_MISMATCH',
]);

interface AdminAccountsDailySettlementMobileCardProps {
  record: DailySettlementRecord;
  onApprove: (record: DailySettlementRecord) => void;
  onFlag: (record: DailySettlementRecord) => void;
  onViewDetail?: (record: DailySettlementRecord) => void;
}

export function AdminAccountsDailySettlementMobileCard({
  record,
  onApprove,
  onFlag,
  onViewDetail,
}: AdminAccountsDailySettlementMobileCardProps) {
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');
  const updateIssueLabel = typeof t.has === 'function' && t.has('UPDATE_ISSUE') ? t('UPDATE_ISSUE') : 'Update Issue';

  const resolvedReason = record.discrepancyReason
    ? (KNOWN_DISCREPANCY_REASONS.has(record.discrepancyReason)
      ? t(`MODAL_FLAG.REASONS.${record.discrepancyReason}`)
      : record.discrepancyReason)
    : null;

  return (
    <div className="p-4 space-y-3" data-testid="admin_accounts_daily_settlement-mobile-card">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-sm text-text-primary">{displayValue(record.branchName)}</p>
          <p className="text-xs text-text-secondary">
            {formatSettlementDate(record.date, locale)} · {displayValue(record.shiftName)}
          </p>
          <p className="text-xs text-text-secondary">{displayValue(record.managerName)}</p>
          {record.bankReferenceNumber ? (
            <p className="text-xs font-mono text-text-secondary truncate">{record.bankReferenceNumber}</p>
          ) : (
            <p className="text-xs italic text-text-secondary">{t('DIRECT_COUNTER')}</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              record.status === 'APPROVED'
                ? 'border-success bg-success-bg text-success-text'
                : record.status === 'DISCREPANCY_FLAGGED'
                  ? 'border-danger bg-danger-bg text-danger-text'
                  : 'border-warning bg-warning-bg text-warning-text'
            }`}
          >
            {record.status === 'APPROVED' && <Check className="h-3 w-3" aria-hidden="true" />}
            {record.status === 'DISCREPANCY_FLAGGED' && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
            {record.status === 'PENDING_APPROVAL' && <Clock className="h-3 w-3" aria-hidden="true" />}
            <span>{t(`STATUS.${record.status}`)}</span>
          </span>
          {record.status === 'DISCREPANCY_FLAGGED' && record.resolutionAction && (
            <span className="inline-flex items-center rounded border border-border bg-surface-highlight px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-text-primary">
              {t(`RESOLUTION.${record.resolutionAction}`)}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <span className="text-text-secondary">{t('TABLE.OPENING_CASH')}</span>
          <p className="font-mono text-text-primary">{formatPaiseToRupees(record.openingCash, locale, record.currency)}</p>
        </div>
        <div>
          <span className="text-text-secondary">{t('TABLE.COLLECTIONS')}</span>
          <p className="font-mono text-text-primary">
            {formatPaiseToRupees(record.cashCollected, locale, record.currency)} ({t('CASH_LABEL')}) / {formatPaiseToRupees(record.upiCollected, locale, record.currency)} ({t('UPI_LABEL')})
          </p>
        </div>
        <div>
          <span className="text-text-secondary">{t('TABLE.EXPENSES')}</span>
          <p className="font-mono text-text-primary">{formatPaiseToRupees(record.expensesPaid, locale, record.currency)}</p>
        </div>
        <div>
          <span className="text-text-secondary">{t('TABLE.VARIANCE')}</span>
          <p className={`font-mono font-semibold ${record.difference < 0 ? 'text-danger-text' : record.difference > 0 ? 'text-success-text' : 'text-text-secondary'}`}>
            {record.difference > 0 ? '+' : ''}{formatPaiseToRupees(record.difference, locale, record.currency)}
          </p>
        </div>
        <div>
          <span className="text-text-secondary">{t('TABLE.EXPECTED_CASH')}</span>
          <p className="font-mono font-medium text-text-primary">{formatPaiseToRupees(record.expectedClosingCash, locale, record.currency)}</p>
        </div>
        <div>
          <span className="text-text-secondary">{t('TABLE.HANDOVER_CASH')}</span>
          <p className="font-mono font-semibold text-text-primary">{formatPaiseToRupees(record.actualHandoverCash, locale, record.currency)}</p>
        </div>
      </div>

      {(record.status === 'APPROVED' || resolvedReason || record.managerNotes || record.adminNotes || record.resolutionNotes) && (
        <div className="space-y-1 rounded-lg border border-border bg-surface-highlight px-3 py-2 text-xs">
          {record.status === 'APPROVED' && (
            <p className="flex items-center gap-1 font-medium text-success-text">
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{displayValue(record.approvedBy ?? t('STATUS.APPROVED'))}</span>
            </p>
          )}
          {resolvedReason && (
            <p className="text-danger-text">
              <span className="font-semibold">{t('MODAL_FLAG.REASON_LABEL')}:</span> {resolvedReason}
            </p>
          )}
          {record.adminNotes && <p className="text-text-primary">{record.adminNotes}</p>}
          {record.resolutionNotes && <p className="text-text-secondary">{record.resolutionNotes}</p>}
          {record.managerNotes && <p className="text-text-secondary">{record.managerNotes}</p>}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {record.status === 'PENDING_APPROVAL' && (
          <>
            <button
              type="button"
              onClick={() => onApprove(record)}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-success px-3 py-2 text-xs font-semibold text-on-success focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('ACTIONS.APPROVE_CLEAR')}</span>
            </button>
            <button
              type="button"
              onClick={() => onFlag(record)}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('ACTIONS.FLAG_DISCREPANCY')}</span>
            </button>
          </>
        )}
        {record.status === 'DISCREPANCY_FLAGGED' && (
          <>
            <button
              type="button"
              onClick={() => onApprove(record)}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-warning bg-warning-bg px-3 py-2 text-xs font-semibold text-warning-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('REAUDIT_CLEAR')}</span>
            </button>
            <button
              type="button"
              onClick={() => onFlag(record)}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{updateIssueLabel}</span>
            </button>
          </>
        )}
        {onViewDetail && (
          <button
            type="button"
            onClick={() => onViewDetail(record)}
            aria-label={t('ACTIONS.VIEW_DETAILS')}
            title={t('ACTIONS.VIEW_DETAILS')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        {isSafeSettlementHttpUrl(record.bankDepositSlipUrl) && record.bankDepositSlipUrl && (
          <a
            href={record.bankDepositSlipUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('ACTIONS.VIEW_SLIP')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-primary-text hover:bg-primary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        )}
        <button
          type="button"
          onClick={() => printDailySettlementVoucher(record, { locale, voucherTitle: t('PRINT.VOUCHER_TITLE'), org: t('PRINT.VOUCHER_ORG'), subtitle: t('PRINT.VOUCHER_SUBTITLE'), badge: t('PRINT.VOUCHER_BADGE'), date: t('PRINT.COL_DATE'), shift: t('PRINT.COL_SHIFT'), branchShiftTitle: t('PRINT.BRANCH_SHIFT_TITLE'), handedOverBy: t('PRINT.HANDED_OVER_BY'), notes: t('PRINT.NOTES'), auditStatusTitle: t('PRINT.AUDIT_STATUS_TITLE'), status: t('PRINT.COL_STATUS'), approvedBy: t('PRINT.APPROVED_BY'), pendingAudit: t('PENDING_AUDIT'), bankRef: t('PRINT.BANK_REF'), particularsHeader: t('PRINT.PARTICULARS_HEADER'), amountHeader: t('PRINT.AMOUNT_HEADER'), rowOpening: t('PRINT.ROW_OPENING'), rowCashIn: t('PRINT.ROW_CASH_IN'), rowUpiIn: t('PRINT.ROW_UPI_IN'), rowExpenses: t('PRINT.ROW_EXPENSES'), rowExpected: t('PRINT.ROW_EXPECTED'), rowActual: t('PRINT.ROW_ACTUAL'), rowVariance: t('PRINT.ROW_VARIANCE'), exactMatch: t('PRINT.EXACT_MATCH'), resolutionLabel: t('PRINT.RESOLUTION_LABEL'), resDeductSalary: t('PRINT.RES_DEDUCT_SALARY'), resCarryForward: t('PRINT.RES_CARRY_FORWARD'), resImmediateDeposit: t('PRINT.RES_IMMEDIATE_DEPOSIT'), resWriteOff: t('PRINT.RES_WRITE_OFF'), sigManager: t('PRINT.SIG_MANAGER'), sigAuditor: t('PRINT.SIG_AUDITOR'), sigTreasury: t('PRINT.SIG_TREASURY') })}
          aria-label={t('PRINT_VOUCHER_ARIA', { branch: displayValue(record.branchName), date: record.date })}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default AdminAccountsDailySettlementMobileCard;
