// RESPONSIBILITY: Audit detail dialog wired to ?view=detail&id=<uuid> via fetchDailySettlementById.
'use client';

import { fetchDailySettlementById } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/api/admin_accounts_daily_settlement.api';
import {
  adminAccountsDailySettlementKeys,
  type AdminAccountsDailySettlementQueryScope,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/api/admin_accounts_daily_settlement.query_keys';
import type { DailySettlementRecord } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import {
  formatPaiseToRupees,
  formatSettlementDate,
  isSafeSettlementHttpUrl,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';
import { printDailySettlementVoucher } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/adminAccountsDailySettlementPrintVoucher';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { getCurrentUser } from '@/lib/auth';
import { displayValue } from '@/lib/display_value';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Check, ExternalLink, Loader2, Printer, ShieldAlert } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

const KNOWN_DISCREPANCY_REASONS = new Set([
  'CASH_SHORTAGE',
  'MISSING_SLIP',
  'UNAUTHORIZED_EXPENSE',
  'RECORD_MISMATCH',
]);

interface AdminAccountsDailySettlementDetailDrawerProps {
  detailId: string | null;
  fallbackRecord: DailySettlementRecord | null;
  onClose: () => void;
  onApprove: (record: DailySettlementRecord) => void;
  onFlag: (record: DailySettlementRecord) => void;
}

export function AdminAccountsDailySettlementDetailDrawer({
  detailId,
  fallbackRecord,
  onClose,
  onApprove,
  onFlag,
}: AdminAccountsDailySettlementDetailDrawerProps) {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');
  const locale = useLocale();
  const user = getCurrentUser('admin');
  const scope: AdminAccountsDailySettlementQueryScope = {
    tenantId: typeof user?.libraryId === 'string' ? user.libraryId : undefined,
    userId: typeof user?.userId === 'string' ? user.userId : undefined,
    ...(typeof user?.role === 'string' && user.role ? { role: user.role } : {}),
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: [...adminAccountsDailySettlementKeys.all, 'detail', scope, detailId ?? 'none'],
    queryFn: () => fetchDailySettlementById(detailId as string),
    enabled: Boolean(detailId),
    placeholderData: fallbackRecord ?? undefined,
  });

  if (!detailId) return null;

  const record = data ?? fallbackRecord;
  const label = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const resolvedReason = record?.discrepancyReason
    ? (KNOWN_DISCREPANCY_REASONS.has(record.discrepancyReason)
      ? t(`MODAL_FLAG.REASONS.${record.discrepancyReason}`)
      : record.discrepancyReason)
    : null;
  const formattedApprovedAt = record?.approvedAt && !Number.isNaN(Date.parse(record.approvedAt))
    ? new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(record.approvedAt))
    : null;

  return (
    <Dialog open={Boolean(detailId)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{label('DETAIL_TITLE', 'Settlement Audit Trail')}</DialogTitle>
          <DialogDescription>
            {record ? `${displayValue(record.branchName)} · ${formatSettlementDate(record.date, locale)} · ${displayValue(record.shiftName)}` : detailId}
          </DialogDescription>
        </DialogHeader>

        {isLoading && !record && (
          <div role="status" className="flex items-center justify-center gap-2 py-10 text-sm text-text-secondary">
            <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
            <span>{label('AUDIT_LOADING', 'Loading audit details...')}</span>
          </div>
        )}

        {isError && !record && (
          <div role="alert" className="flex items-center gap-2 rounded-lg border border-danger bg-danger-bg p-3 text-xs text-danger-text">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{label('AUDIT_ERROR', 'Unable to load settlement audit details.')}</span>
          </div>
        )}

        {record && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface-highlight p-3.5 sm:grid-cols-3">
              <div><span className="text-text-secondary">{t('TABLE.MANAGER')}</span><p className="font-semibold text-text-primary">{displayValue(record.managerName)}</p></div>
              <div><span className="text-text-secondary">{t('TABLE.STATUS')}</span><p className="font-semibold text-text-primary">{t(`STATUS.${record.status}`)}</p></div>
              <div><span className="text-text-secondary">{t('MODAL_APPROVE.BANK_REF')}</span><p className="font-mono text-text-primary">{displayValue(record.bankReferenceNumber)}</p></div>
              <div><span className="text-text-secondary">{t('TABLE.OPENING_CASH')}</span><p className="font-mono text-text-primary">{formatPaiseToRupees(record.openingCash, locale, record.currency)}</p></div>
              <div><span className="text-text-secondary">{t('CASH_LABEL')} / {t('UPI_LABEL')}</span><p className="font-mono text-text-primary">{formatPaiseToRupees(record.cashCollected, locale, record.currency)} / {formatPaiseToRupees(record.upiCollected, locale, record.currency)}</p></div>
              <div><span className="text-text-secondary">{t('TABLE.EXPENSES')}</span><p className="font-mono text-text-primary">{formatPaiseToRupees(record.expensesPaid, locale, record.currency)}</p></div>
              <div><span className="text-text-secondary">{t('TABLE.EXPECTED_CASH')}</span><p className="font-mono font-medium text-text-primary">{formatPaiseToRupees(record.expectedClosingCash, locale, record.currency)}</p></div>
              <div><span className="text-text-secondary">{t('TABLE.HANDOVER_CASH')}</span><p className="font-mono font-semibold text-text-primary">{formatPaiseToRupees(record.actualHandoverCash, locale, record.currency)}</p></div>
              <div>
                <span className="text-text-secondary">{t('TABLE.VARIANCE')}</span>
                <p className={`font-mono font-bold ${record.difference < 0 ? 'text-danger-text' : record.difference > 0 ? 'text-success-text' : 'text-text-secondary'}`}>
                  {record.difference > 0 ? '+' : ''}{formatPaiseToRupees(record.difference, locale, record.currency)}
                </p>
              </div>
            </div>

            {(resolvedReason || record.resolutionAction || record.adminNotes || record.resolutionNotes || record.managerNotes || record.approvedBy) && (
              <div className="space-y-2 rounded-lg border border-border bg-card p-3.5">
                {resolvedReason && (
                  <p className="text-danger-text"><span className="font-semibold">{label('DISCREPANCY_REASON', 'Discrepancy Reason')}:</span> {resolvedReason}</p>
                )}
                {record.resolutionAction && (
                  <p className="text-text-primary"><span className="font-semibold">{label('RESOLUTION_ACTION', 'Resolution Action')}:</span> {t(`RESOLUTION.${record.resolutionAction}`)}</p>
                )}
                {record.adminNotes && (
                  <p className="text-text-primary break-words"><span className="font-semibold">{t('MODAL_APPROVE.ADMIN_NOTES_LABEL')}:</span> {record.adminNotes}</p>
                )}
                {record.resolutionNotes && (
                  <p className="text-text-secondary break-words">{record.resolutionNotes}</p>
                )}
                {record.managerNotes && (
                  <p className="text-text-secondary break-words"><span className="font-semibold">{label('MANAGER_NOTES', 'Manager Notes')}:</span> {record.managerNotes}</p>
                )}
                {record.approvedBy && (
                  <p className="text-success-text">
                    <span className="font-semibold">{label('APPROVED_BY', 'Approved By')}:</span> {displayValue(record.approvedBy)}
                    {formattedApprovedAt ? ` · ${formattedApprovedAt}` : ''}
                  </p>
                )}
              </div>
            )}

            {isSafeSettlementHttpUrl(record.bankDepositSlipUrl) && record.bankDepositSlipUrl && (
              <a
                href={record.bankDepositSlipUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('ACTIONS.VIEW_SLIP')}</span>
              </a>
            )}
          </div>
        )}

        <DialogFooter className="flex flex-wrap gap-2 pt-2">
          <button type="button" onClick={onClose} className="min-h-11 rounded-md border border-border bg-card px-4 text-xs font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            {label('CLOSE', 'Close')}
          </button>
          {record && (
            <>
              <button type="button" onClick={() => printDailySettlementVoucher(record, { voucherTitle: t('PRINT.VOUCHER_TITLE'), org: t('PRINT.VOUCHER_ORG'), subtitle: t('PRINT.VOUCHER_SUBTITLE'), badge: t('PRINT.VOUCHER_BADGE'), date: t('PRINT.COL_DATE'), shift: t('PRINT.COL_SHIFT'), branchShiftTitle: t('PRINT.BRANCH_SHIFT_TITLE'), handedOverBy: t('PRINT.HANDED_OVER_BY'), notes: t('PRINT.NOTES'), auditStatusTitle: t('PRINT.AUDIT_STATUS_TITLE'), status: t('PRINT.COL_STATUS'), approvedBy: t('PRINT.APPROVED_BY'), pendingAudit: t('PENDING_AUDIT'), bankRef: t('PRINT.BANK_REF'), particularsHeader: t('PRINT.PARTICULARS_HEADER'), amountHeader: t('PRINT.AMOUNT_HEADER'), rowOpening: t('PRINT.ROW_OPENING'), rowCashIn: t('PRINT.ROW_CASH_IN'), rowUpiIn: t('PRINT.ROW_UPI_IN'), rowExpenses: t('PRINT.ROW_EXPENSES'), rowExpected: t('PRINT.ROW_EXPECTED'), rowActual: t('PRINT.ROW_ACTUAL'), rowVariance: t('PRINT.ROW_VARIANCE'), exactMatch: t('PRINT.EXACT_MATCH'), resolutionLabel: t('PRINT.RESOLUTION_LABEL'), resDeductSalary: t('PRINT.RES_DEDUCT_SALARY'), resCarryForward: t('PRINT.RES_CARRY_FORWARD'), resImmediateDeposit: t('PRINT.RES_IMMEDIATE_DEPOSIT'), resWriteOff: t('PRINT.RES_WRITE_OFF'), sigManager: t('PRINT.SIG_MANAGER'), sigAuditor: t('PRINT.SIG_AUDITOR'), sigTreasury: t('PRINT.SIG_TREASURY') })} className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('PRINT_VOUCHER_TITLE')}</span>
              </button>
              {(record.status === 'PENDING_APPROVAL' || record.status === 'DISCREPANCY_FLAGGED') && (
                <>
                  <button type="button" onClick={() => { onClose(); onFlag(record); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-danger bg-danger-bg px-3 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{record.status === 'DISCREPANCY_FLAGGED' ? label('UPDATE_ISSUE', 'Update Issue') : t('ACTIONS.FLAG_DISCREPANCY')}</span>
                  </button>
                  <button type="button" onClick={() => { onClose(); onApprove(record); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-success px-3 text-xs font-semibold text-on-success hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{record.status === 'DISCREPANCY_FLAGGED' ? t('REAUDIT_CLEAR') : t('ACTIONS.APPROVE_CLEAR')}</span>
                  </button>
                </>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AdminAccountsDailySettlementDetailDrawer;
