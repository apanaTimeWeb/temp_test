'use client';
// Responsibility: AdminAccountsDailySettlementTableRow component owned by accounts_daily_settlement.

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

interface AdminAccountsDailySettlementTableRowProps {
  record: DailySettlementRecord;
  onApprove: (record: DailySettlementRecord) => void;
  onFlag: (record: DailySettlementRecord) => void;
  onViewDetail?: (record: DailySettlementRecord) => void;
}

export function AdminAccountsDailySettlementTableRow({
  record,
  onApprove,
  onFlag,
  onViewDetail,
}: AdminAccountsDailySettlementTableRowProps) {
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');
  const isShortage = record.difference < 0;
  const isSurplus = record.difference > 0;
  const resolvedReason = record.discrepancyReason
    ? (KNOWN_DISCREPANCY_REASONS.has(record.discrepancyReason)
      ? t(`MODAL_FLAG.REASONS.${record.discrepancyReason}`)
      : record.discrepancyReason)
    : null;
  const updateIssueLabel = typeof t.has === 'function' && t.has('UPDATE_ISSUE') ? t('UPDATE_ISSUE') : 'Update Issue';

  return (
    <tr className="group hover:bg-surface-hover even:bg-surface-zebra motion-safe:transition-colors">
      <td className="px-2.5 py-3 whitespace-nowrap">
        <p className="font-medium text-text-primary">{formatSettlementDate(record.date, locale)}</p>
        <p className="text-xs text-text-secondary">{record.shiftName}</p>
      </td>

      <td className="px-2.5 py-3 whitespace-nowrap">
        <p className="font-medium text-text-primary">{displayValue(record.branchName)}</p>
        {record.bankReferenceNumber ? (
          <p className="text-xs font-mono text-text-secondary">{record.bankReferenceNumber}</p>
        ) : (
          <p className="text-xs italic text-text-secondary">{t('DIRECT_COUNTER')}</p>
        )}
      </td>

      <td className="px-2.5 py-3 whitespace-nowrap">
        <p className="font-medium text-text-primary">{displayValue(record.managerName)}</p>
        {record.managerNotes && (
          <p className="text-xs text-text-secondary truncate max-w-36" title={record.managerNotes}>
            {record.managerNotes}
          </p>
        )}
      </td>

      <td className="px-2.5 py-3 text-right font-mono text-text-primary whitespace-nowrap">
        {formatPaiseToRupees(record.openingCash, locale, record.currency)}
      </td>

      <td className="px-2.5 py-3 text-right whitespace-nowrap">
        <p className="font-mono font-medium text-text-primary">{formatPaiseToRupees(record.cashCollected, locale, record.currency)} ({t('CASH_LABEL')})</p>
        <p className="font-mono text-xs text-text-secondary">{formatPaiseToRupees(record.upiCollected, locale, record.currency)} ({t('UPI_LABEL')})</p>
      </td>

      <td className="px-2.5 py-3 text-right font-mono text-text-primary whitespace-nowrap">
        {formatPaiseToRupees(record.expensesPaid, locale, record.currency)}
      </td>

      <td className="px-2.5 py-3 text-right font-mono font-medium text-text-primary whitespace-nowrap">
        {formatPaiseToRupees(record.expectedClosingCash, locale, record.currency)}
      </td>

      <td className="px-2.5 py-3 text-right font-mono font-semibold text-text-primary whitespace-nowrap">
        {formatPaiseToRupees(record.actualHandoverCash, locale, record.currency)}
      </td>

      <td className="px-2.5 py-3 text-right font-mono whitespace-nowrap">
        {isShortage ? (
          <span className="inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-xs font-bold bg-danger-bg text-danger-text border border-danger">
            {formatPaiseToRupees(record.difference, locale, record.currency)}
          </span>
        ) : isSurplus ? (
          <span className="inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-xs font-bold bg-success-bg text-success-text border border-success">
            +{formatPaiseToRupees(record.difference, locale, record.currency)}
          </span>
        ) : (
          <span className="text-xs text-text-secondary">{formatPaiseToRupees(0, locale, record.currency)}</span>
        )}
      </td>

      <td className="px-2.5 py-3 text-center whitespace-nowrap">
        {record.status === 'PENDING_APPROVAL' && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-warning bg-warning-bg px-2.5 py-0.5 text-xs font-semibold text-warning-text">
            <Clock className="h-3 w-3" aria-hidden="true" />
            <span>{t('STATUS.PENDING_APPROVAL')}</span>
          </span>
        )}
        {record.status === 'APPROVED' && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
            <Check className="h-3 w-3" aria-hidden="true" />
            <span>{t('STATUS.APPROVED')}</span>
          </span>
        )}
        {record.status === 'DISCREPANCY_FLAGGED' && (
          <div className="flex flex-col items-center gap-1 max-w-52 mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-danger bg-danger-bg px-2.5 py-0.5 text-xs font-semibold text-danger-text">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              <span>{t('STATUS.DISCREPANCY_FLAGGED')}</span>
            </span>
            {record.resolutionAction && (
              <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold uppercase tracking-wider bg-surface-highlight text-text-primary border border-border shadow-card">
                {t(`RESOLUTION.${record.resolutionAction}`)}
              </span>
            )}
            {resolvedReason && (
              <span className="text-xs text-danger-text truncate max-w-full" title={resolvedReason}>
                {resolvedReason}
              </span>
            )}
            {record.adminNotes && (
              <span className="text-xs text-text-secondary truncate max-w-full" title={record.adminNotes}>
                {record.adminNotes}
              </span>
            )}
          </div>
        )}
        {record.status === 'APPROVED' && record.adminNotes && (
          <p className="mt-1 text-xs text-text-secondary truncate max-w-44 mx-auto" title={record.adminNotes}>
            {record.adminNotes}
          </p>
        )}
      </td>

      <td className="sticky right-0 z-10 bg-card group-hover:bg-surface-hover px-2.5 py-3 text-center shadow-card">
        <div className="inline-flex flex-wrap items-center justify-center gap-1 max-w-48">
          {record.status === 'PENDING_APPROVAL' && (
            <>
              <button
                type="button"
                onClick={() => onApprove(record)}
                title={t('ACTIONS.APPROVE_CLEAR')}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-success hover:opacity-90 px-3 py-1.5 text-xs font-semibold text-on-success shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-transform motion-safe:hover:scale-[1.02]"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('ACTIONS.APPROVE_CLEAR')}</span>
              </button>
              <button
                type="button"
                onClick={() => onFlag(record)}
                title={t('ACTIONS.FLAG_DISCREPANCY')}
                className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-danger bg-danger-bg hover:opacity-90 px-2.5 py-1.5 text-xs font-semibold text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity"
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
                title={t('REAUDIT_CLEAR')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-warning bg-warning-bg hover:opacity-90 px-3 py-1.5 text-xs font-semibold text-warning-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning min-h-11 motion-safe:transition-opacity"
              >
                <Check className="h-3.5 w-3.5 text-warning-text" aria-hidden="true" />
                <span>{t('REAUDIT_CLEAR')}</span>
              </button>
              <button
                type="button"
                onClick={() => onFlag(record)}
                title={updateIssueLabel}
                className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-danger bg-danger-bg hover:opacity-90 px-2.5 py-1.5 text-xs font-semibold text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity"
              >
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{updateIssueLabel}</span>
              </button>
            </>
          )}

          {record.status === 'APPROVED' && (
            <span className="text-xs text-text-secondary flex items-center gap-1 font-medium">
              <Check className="h-3.5 w-3.5 text-success-text" aria-hidden="true" />
              <span>{displayValue(record.approvedBy ?? t('STATUS.APPROVED'))}</span>
            </span>
          )}

          {onViewDetail && (
            <button
              type="button"
              onClick={() => onViewDetail(record)}
              title={t('ACTIONS.VIEW_DETAILS')}
              aria-label={t('ACTIONS.VIEW_DETAILS')}
              className="inline-flex min-h-11 min-w-11 items-center justify-center p-1.5 rounded-md border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          {isSafeSettlementHttpUrl(record.bankDepositSlipUrl) && record.bankDepositSlipUrl && (
            <a
              href={record.bankDepositSlipUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={t('ACTIONS.VIEW_SLIP')}
              aria-label={t('ACTIONS.VIEW_SLIP')}
              className="inline-flex min-h-11 min-w-11 items-center justify-center p-1.5 rounded-md text-primary-text hover:bg-primary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}

          <button
            type="button"
            onClick={() => printDailySettlementVoucher(record, { voucherTitle: t('PRINT.VOUCHER_TITLE'), org: t('PRINT.VOUCHER_ORG'), subtitle: t('PRINT.VOUCHER_SUBTITLE'), badge: t('PRINT.VOUCHER_BADGE'), date: t('PRINT.COL_DATE'), shift: t('PRINT.COL_SHIFT'), branchShiftTitle: t('PRINT.BRANCH_SHIFT_TITLE'), handedOverBy: t('PRINT.HANDED_OVER_BY'), notes: t('PRINT.NOTES'), auditStatusTitle: t('PRINT.AUDIT_STATUS_TITLE'), status: t('PRINT.COL_STATUS'), approvedBy: t('PRINT.APPROVED_BY'), pendingAudit: t('PENDING_AUDIT'), bankRef: t('PRINT.BANK_REF'), particularsHeader: t('PRINT.PARTICULARS_HEADER'), amountHeader: t('PRINT.AMOUNT_HEADER'), rowOpening: t('PRINT.ROW_OPENING'), rowCashIn: t('PRINT.ROW_CASH_IN'), rowUpiIn: t('PRINT.ROW_UPI_IN'), rowExpenses: t('PRINT.ROW_EXPENSES'), rowExpected: t('PRINT.ROW_EXPECTED'), rowActual: t('PRINT.ROW_ACTUAL'), rowVariance: t('PRINT.ROW_VARIANCE'), exactMatch: t('PRINT.EXACT_MATCH'), resolutionLabel: t('PRINT.RESOLUTION_LABEL'), resDeductSalary: t('PRINT.RES_DEDUCT_SALARY'), resCarryForward: t('PRINT.RES_CARRY_FORWARD'), resImmediateDeposit: t('PRINT.RES_IMMEDIATE_DEPOSIT'), resWriteOff: t('PRINT.RES_WRITE_OFF'), sigManager: t('PRINT.SIG_MANAGER'), sigAuditor: t('PRINT.SIG_AUDITOR'), sigTreasury: t('PRINT.SIG_TREASURY') })}
            title={t('PRINT_VOUCHER_TITLE')}
            aria-label={t('PRINT_VOUCHER_ARIA', { branch: displayValue(record.branchName), date: record.date })}
            className="inline-flex min-h-11 min-w-11 items-center justify-center p-1.5 rounded-md border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </td>
    </tr>
  );
}

export default AdminAccountsDailySettlementTableRow;
