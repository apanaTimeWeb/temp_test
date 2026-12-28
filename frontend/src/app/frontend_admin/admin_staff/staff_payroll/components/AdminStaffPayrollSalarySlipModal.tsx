'use client';

import { fetchAdminStaffPayrollSlip } from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.api';
import type { StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import { normalizePayrollRecords } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/adminStaffPayrollNormalizer';
import { sharePayrollSlipWhatsApp } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/adminStaffPayrollExports';
import { formatAdminStaffPayrollCurrency } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/formatAdminStaffPayrollCurrency';
import {
  resolveAdminStaffPayrollErrorMessage,
  toPayrollApiError,
} from '@/app/frontend_admin/admin_staff/staff_payroll/utils/resolveAdminStaffPayrollErrorMessage';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Building2, CheckCircle2, MessageSquare, Printer } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAYMENT_MODE_KEYS = {
  BANK_TRANSFER: 'MODE_BANK_TRANSFER',
  UPI: 'MODE_UPI',
  CASH: 'MODE_CASH',
} as const;

interface Props {
  record: StaffSalaryRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export function AdminStaffPayrollSalarySlipModal({ record: initialRecord, isOpen, onClose }: Props) {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const locale = useLocale();
  const intlLocale = locale === 'hi' ? 'hi-IN' : 'en-IN';
  const [liveSlip, setLiveSlip] = useState<StaffSalaryRecord | null>(null);
  const [slipLoading, setSlipLoading] = useState(false);
  const [slipError, setSlipError] = useState<string | null>(null);
  const recordId = initialRecord?.id ?? '';

  useEffect(() => {
    setLiveSlip(null);
    setSlipError(null);
    if (!isOpen || !recordId || !UUID_PATTERN.test(recordId)) { setSlipLoading(false); return; }
    let active = true;
    setSlipLoading(true);
    void fetchAdminStaffPayrollSlip(recordId)
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data) { setSlipError(resolveAdminStaffPayrollErrorMessage(toPayrollApiError(res, 'Could not refresh live salary slip.'))); return; }
        const [normalized] = normalizePayrollRecords([res.data]);
        if (normalized) setLiveSlip(normalized);
      })
      .catch(() => { if (active) setSlipError('Could not refresh live salary slip; showing cached summary.'); })
      .finally(() => { if (active) setSlipLoading(false); });
    return () => { active = false; };
  }, [isOpen, recordId]);

  const record = liveSlip && liveSlip.id === initialRecord?.id ? liveSlip : initialRecord;
  if (!record) return null;

  const displayRef = UUID_PATTERN.test(record.id) ? `REF-${record.id.slice(0, 8).toUpperCase()}` : record.id;
  const disbursedDateText = record.disbursedAt && !Number.isNaN(Date.parse(record.disbursedAt))
    ? new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium' }).format(new Date(record.disbursedAt))
    : '—';
  const methodKey = record.paymentMethod ? PAYMENT_MODE_KEYS[record.paymentMethod as keyof typeof PAYMENT_MODE_KEYS] : undefined;
  const methodLabel = methodKey ? t(methodKey) : (record.paymentMethod ?? '—');

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{t('MODAL_SLIP_TITLE')}</DialogTitle>
          {slipLoading ? <p role="status" className="text-xs text-text-secondary">Refreshing latest salary slip...</p> : null}
          {slipError ? <p role="alert" className="text-xs text-warning-text">{slipError}</p> : null}
        </DialogHeader>

        <div id="salary-slip-printable" className="space-y-4 rounded-xl border border-border bg-card p-5 text-sm shadow-sm">
          <div className="flex items-start justify-between border-b border-border pb-3">
            <div>
              <div className="flex items-center gap-2 text-primary-text font-bold">
                <Building2 size={18} />
                <span>{t('SLIP_COMPANY_HEADER')}</span>
              </div>
              <p className="mt-0.5 text-xs text-text-secondary">{record.branchName} · {t('SLIP_DIVISION')}</p>
            </div>
            <div className="text-end">
              <span className="rounded bg-surface px-2 py-0.5 text-xs font-semibold uppercase text-text-secondary border border-border">
                {record.month}
              </span>
              <p className="mt-1 text-xs font-mono text-text-secondary">{t('SLIP_REF')}: {displayRef}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-lg bg-surface p-3 text-xs">
            <div className="space-y-1">
              <p><span className="text-text-secondary">{t('SLIP_NAME')}:</span> <strong className="text-text-primary">{record.staffName}</strong></p>
              <p><span className="text-text-secondary">{t('SLIP_EMP_ID')}:</span> <span className="font-mono">{record.staffId}</span></p>
              <p><span className="text-text-secondary">{t('SLIP_DESIGNATION')}:</span> {record.role}</p>
            </div>
            <div className="space-y-1 text-end">
              <p><span className="text-text-secondary">{t('SLIP_BANK_NAME')}:</span> {record.bankDetails.bankName}</p>
              <p><span className="text-text-secondary">{t('SLIP_ACC_NO')}:</span> <span className="font-mono">{record.bankDetails.accountNoMasked}</span></p>
              <p><span className="text-text-secondary">{t('SLIP_IFSC')}:</span> <span className="font-mono">{record.bankDetails.ifsc}</span></p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 rounded-lg border border-border p-2.5 text-center text-xs">
            <div><span className="text-text-secondary block text-xs uppercase">{t('SLIP_WORKING_DAYS')}</span><strong className="text-text-primary text-sm">{record.attendanceStats.totalWorkingDays}</strong></div>
            <div><span className="text-text-secondary block text-xs uppercase">{t('SLIP_DAYS_WORKED')}</span><strong className="text-success-text text-sm">{record.attendanceStats.presentDays}</strong></div>
            <div><span className="text-text-secondary block text-xs uppercase">{t('SLIP_ABSENT_DAYS')}</span><strong className="text-danger-text text-sm">{record.attendanceStats.absentDays}</strong></div>
            <div><span className="text-text-secondary block text-xs uppercase">{t('SLIP_LEAVES')}</span><strong className="text-text-secondary text-sm">{record.attendanceStats.leavesTaken}</strong></div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-b border-border py-3 text-xs">
            <div className="space-y-1.5">
              <h4 className="font-bold text-text-primary uppercase tracking-wider text-xs">{t('SLIP_EARNINGS')}</h4>
              <div className="flex justify-between text-text-secondary"><span>{t('SLIP_BASIC_SALARY')}</span><span className="font-mono text-text-primary">{formatAdminStaffPayrollCurrency(record.baseSalary, 2, intlLocale, record.currency)}</span></div>
              <div className="flex justify-between text-text-secondary"><span>{t('SLIP_BONUS')}</span><span className="font-mono text-success-text">+{formatAdminStaffPayrollCurrency(record.allowances, 2, intlLocale, record.currency)}</span></div>
            </div>
            <div className="space-y-1.5 border-s border-border ps-4">
              <h4 className="font-bold text-text-primary uppercase tracking-wider text-xs">{t('SLIP_DEDUCTIONS')}</h4>
              <div className="flex justify-between text-text-secondary"><span>{t('SLIP_UNPAID_ABSENCES')}</span><span className="font-mono text-danger-text">{record.deductions > 0 ? `-${formatAdminStaffPayrollCurrency(record.deductions, 2, intlLocale, record.currency)}` : formatAdminStaffPayrollCurrency(0, 2, intlLocale, record.currency)}</span></div>
              {record.suggestedLop !== undefined && record.suggestedLop > 0 && (
                <div className="flex justify-between text-text-secondary"><span>{typeof t.has === 'function' && t.has('SLIP_SUGGESTED_LOP') ? t('SLIP_SUGGESTED_LOP') : 'Suggested LOP (ref.)'}</span><span className="font-mono text-warning-text">{formatAdminStaffPayrollCurrency(record.suggestedLop, 2, intlLocale, record.currency)}</span></div>
              )}
              {record.advanceSalaryDeduction > 0 && (
                <div className="flex justify-between text-text-secondary"><span>{t('SLIP_ADVANCE_SETTLED')}</span><span className="font-mono text-warning-text">-{formatAdminStaffPayrollCurrency(record.advanceSalaryDeduction, 2, intlLocale, record.currency)}</span></div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-primary-subtle p-4">
            <div>
              <span className="text-xs font-semibold text-text-secondary block">{t('SLIP_NET_PAY')}</span>
              <span className="text-xs text-text-secondary">{t('SLIP_NET_TRANSFER_NOTE')}</span>
            </div>
            <div className="text-end">
              <p className="text-2xl font-black text-primary-text font-mono">{formatAdminStaffPayrollCurrency(record.netPayable, 2, intlLocale, record.currency)}</p>
              {record.status === 'DISBURSED' && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-success-text">
                  <CheckCircle2 size={12} aria-hidden="true" />
                  {t('SLIP_DISBURSED_ON', { date: disbursedDateText, method: methodLabel })}
                </span>
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="mt-2 flex flex-wrap justify-between gap-2 border-t border-border pt-3">
          <button type="button" onClick={onClose} className="min-h-11 rounded-md border border-border px-4 text-xs font-medium text-text-primary hover:bg-surface-hover">
            {t('BTN_CLOSE')}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => sharePayrollSlipWhatsApp(record, record.staffPhone ?? undefined)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-success bg-success-bg px-4 text-xs font-semibold text-success-text hover:opacity-90 motion-safe:transition-colors cursor-pointer"
            >
              <MessageSquare size={14} />
              <span>{t('BTN_WHATSAPP_SLIP')}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-on-primary hover:bg-primary-hover"
            >
              <Printer size={15} />
              {t('BTN_PRINT')}
            </button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
export default AdminStaffPayrollSalarySlipModal;
