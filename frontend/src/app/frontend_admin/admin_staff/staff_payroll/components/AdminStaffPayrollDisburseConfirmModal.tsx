'use client';

import type {
DisburseSalaryInput,
PaymentMethod,
StaffSalaryRecord,
} from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import { formatAdminStaffPayrollCurrency } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/formatAdminStaffPayrollCurrency';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const DisburseConfirmSchema = z.object({
  paymentMethod: z.enum(['BANK_TRANSFER', 'UPI', 'CASH']),
  transactionRef: z.string().trim().min(1),
  notes: z.string().max(1000).optional(),
});

type DisburseConfirmValues = z.infer<typeof DisburseConfirmSchema>;

interface Props {
  record: StaffSalaryRecord | null;
  isOpen: boolean;
  isDisbursing?: boolean;
  submitError?: string | null;
  onClose: () => void;
  onConfirm: (input: DisburseSalaryInput) => void;
}

export function AdminStaffPayrollDisburseConfirmModal({
  record,
  isOpen,
  isDisbursing = false,
  submitError = null,
  onClose,
  onConfirm,
}: Props) {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<DisburseConfirmValues>({
    resolver: zodResolver(DisburseConfirmSchema),
    defaultValues: {
      paymentMethod: 'BANK_TRANSFER',
      transactionRef: '',
      notes: '',
    },
  });

  const recordId = record?.id ?? null;
  useEffect(() => {
    if (isOpen && recordId !== null) {
      reset({
        paymentMethod: 'BANK_TRANSFER',
        transactionRef: '',
        notes: '',
      });
    }
  }, [isOpen, recordId, reset]);

  useEffect(() => {
    if (!isOpen || !isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, isOpen]);

  if (!record) return null;

  const submitForm = handleSubmit((values) => {
    onConfirm({
      payrollId: record.id,
      paymentMethod: values.paymentMethod as PaymentMethod,
      transactionRef: values.transactionRef.trim(),
      notes: values.notes?.trim() || undefined,
    });
  });

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !isDisbursing && !isSubmitting) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-warning-text">
            <ShieldAlert size={20} />
            <DialogTitle>{t('MODAL_DISBURSE_TITLE')}</DialogTitle>
          </div>
          <DialogDescription>{t('MODAL_DISBURSE_DESC')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={submitForm} noValidate className="space-y-4">
          {/* Summary Box */}
          <div className="rounded-xl border border-warning bg-warning-bg p-3.5">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-bold text-text-primary">{record.staffName}</p>
                <p className="text-xs text-text-secondary">{record.role} · {record.branchName}</p>
                <p className="mt-1 text-xs text-text-secondary">
                  {t('LABEL_BANK_SHORT')}: {record.bankDetails.bankName} ({record.bankDetails.accountNoMasked})
                </p>
              </div>
              <div className="text-end">
                <span className="text-xs text-text-secondary">{t('LABEL_NET_PAYABLE')}:</span>
                <p className="text-xl font-extrabold text-primary-text">
                  {formatAdminStaffPayrollCurrency(record.netPayable, 2, undefined, record.currency)}
                </p>
              </div>
            </div>
            {record.advanceSalaryDeduction > 0 && (
              <div className="mt-2.5 pt-2 border-t border-warning flex justify-between text-xs text-warning-text font-medium">
                <span>{t('ADVANCE_DEDUCTION_SETTLED')}:</span>
                <span className="font-mono font-bold">-{formatAdminStaffPayrollCurrency(record.advanceSalaryDeduction, 2, undefined, record.currency)}</span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-text-secondary">
              {t('FIELD_PAYMENT_METHOD')}
            </label>
            <select
              {...register('paymentMethod')}
              className="min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="BANK_TRANSFER">{t('MODE_BANK_TRANSFER')}</option>
              <option value="UPI">{t('MODE_UPI')}</option>
              <option value="CASH">{t('MODE_CASH')}</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-text-secondary">
              {t('FIELD_TXN_REF')}
            </label>
            <input
              maxLength={120}
              type="text"
              aria-invalid={Boolean(errors.transactionRef)}
              aria-describedby={errors.transactionRef ? 'disburse-txn-ref-error' : undefined}
              {...register('transactionRef')}
              placeholder={t('FIELD_TXN_REF_PLACEHOLDER')}
              className="min-h-11 w-full rounded-md border border-border bg-input px-3 font-mono text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {errors.transactionRef ? <p id="disburse-txn-ref-error" role="alert" className="text-xs text-danger-text">{errors.transactionRef.message}</p> : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="disburse-notes" className="block text-xs font-semibold text-text-secondary">
              {typeof t.has === 'function' && t.has('FIELD_NOTES') ? t('FIELD_NOTES' as Parameters<typeof t>[0]) : 'Notes (optional)'}
            </label>
            <textarea
              id="disburse-notes"
              rows={2}
              maxLength={1000}
              {...register('notes')}
              disabled={isDisbursing || isSubmitting}
              placeholder={typeof t.has === 'function' && t.has('FIELD_NOTES_PLACEHOLDER') ? t('FIELD_NOTES_PLACEHOLDER' as Parameters<typeof t>[0]) : 'Optional payout note or bank remark'}
              className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            />
          </div>

          {submitError ? (
            <p role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">{submitError}</p>
          ) : null}

          <p className="text-xs text-danger-text">
            {t('FIELD_DISBURSE_WARNING', {
              amount: record.netPayable.toLocaleString('en-IN'),
              name: record.staffName,
            })}
          </p>

          <DialogFooter className="mt-4 flex justify-end gap-2 border-t border-border pt-3">
            <button
              type="button"
              disabled={isDisbursing || isSubmitting}
              onClick={onClose}
              className="min-h-11 rounded-md border border-border px-4 text-xs font-medium text-text-primary hover:bg-surface-hover disabled:opacity-50"
            >
              {t('BTN_CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isDisbursing || isSubmitting}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
            >
              <CheckCircle2 size={16} />
              {isDisbursing || isSubmitting ? t('BTN_DISBURSING') : t('BTN_CONFIRM_DISBURSE')}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AdminStaffPayrollDisburseConfirmModal;

