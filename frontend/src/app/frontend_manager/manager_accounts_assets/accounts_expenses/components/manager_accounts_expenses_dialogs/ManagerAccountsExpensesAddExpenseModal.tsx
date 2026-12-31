'use client';
// RESPONSIBILITY: RHF v7 + Zod expense creation dialog with dirty-exit guard and DTO-aligned limits.
import { ManagerAccountsExpensesPaymentModeSelector } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_dialogs/ManagerAccountsExpensesPaymentModeSelector';
import {
  MANAGER_ACCOUNTING_EXPENSE_CATEGORIES as CATEGORIES,
  MANAGER_EXPENSES_LIMITS,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';
import { useManagerAccountsExpensesDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/hooks/useManagerAccountsExpensesDialogA11y';
import { parseManagerExpensesDecimalToMinor } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesFormatting';
import {
  managerAccountsExpensesAddExpenseModalSchema,
  type ManagerAccountsExpensesAddExpenseModalFormData,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/schemas/ManagerAccountsExpensesExpenseDraftSchema';
import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle, IndianRupee, Loader2, Receipt, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { useForm, useWatch, type FieldErrors } from 'react-hook-form';

interface Props {
  isOpen: boolean;
  isCreating?: boolean;
  categories?: readonly string[];
  onClose: () => void;
  onAddExpense: (expense: Expense, amount: number) => Promise<boolean> | boolean | void;
}

function getTodayIstDate(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

const buildDefaultValues = (defaultCategory = ''): ManagerAccountsExpensesAddExpenseModalFormData => ({
  expenseDate: getTodayIstDate(),
  category: defaultCategory, description: '', amount: '', mode: 'cash', source: 'petty_cash',
  paidBy: '', voucherNo: '', vendorName: '', receiptUrl: '', notes: '',
});

const FIELD_ORDER: Array<{ name: keyof ManagerAccountsExpensesAddExpenseModalFormData; id: string }> = [
  { name: 'expenseDate', id: 'expense-date-input' },
  { name: 'category', id: 'expense-category-select' },
  { name: 'description', id: 'expense-description-input' },
  { name: 'amount', id: 'expense-amount-input' },
  { name: 'voucherNo', id: 'expense-voucher-input' },
  { name: 'paidBy', id: 'expense-paidby-input' },
];

const INPUT_CLASS =
  'w-full min-h-11 px-3.5 py-2.5 bg-input border border-border rounded-xl text-xs text-text-primary placeholder:text-text-secondary outline-none focus:border-border-focus focus:ring-2 focus:ring-border-focus';

export function ManagerAccountsExpensesAddExpenseModal({ isOpen, isCreating = false, categories, onClose, onAddExpense }: Props) {
  const tUi = useTranslations('manager.manager_expenses.ui');
  const categoryOptions = categories ?? [];
  const defaultCategory = categoryOptions[0] ?? '';
  const formatCategoryLabel = (c: string) => {
    const known = (CATEGORIES as readonly string[]).includes(c);
    return known ? tUi(`category_${c.toLowerCase()}`) : c;
  };
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  const { register, handleSubmit, reset, control, setValue, formState: { errors, isSubmitting, isDirty } } =
    useForm<ManagerAccountsExpensesAddExpenseModalFormData>({
      resolver: zodResolver(managerAccountsExpensesAddExpenseModalSchema),
      defaultValues: buildDefaultValues(defaultCategory),
    });

  const busy = isSubmitting || isCreating;
  const selectedMode = useWatch({ control, name: 'mode' });
  const selectedCategory = useWatch({ control, name: 'category' });
  const selectedSource = useWatch({ control, name: 'source' }) || (selectedMode === 'cash' ? 'petty_cash' : 'bank_direct');

  const requestClose = useCallback(() => {
    if (busy) return;
    if (isDirty) { setShowDiscardConfirm(true); return; }
    setShowDiscardConfirm(false);
    reset(buildDefaultValues(defaultCategory));
    onClose();
  }, [busy, isDirty, reset, onClose, defaultCategory]);

  const confirmDiscard = useCallback(() => {
    setShowDiscardConfirm(false);
    reset(buildDefaultValues(defaultCategory));
    onClose();
  }, [reset, onClose, defaultCategory]);

  useModalScrollLock(isOpen);
  const dialogRef = useManagerAccountsExpensesDialogA11y(isOpen, requestClose, busy);

  useEffect(() => {
    if (!isOpen) { setShowDiscardConfirm(false); reset(buildDefaultValues(defaultCategory)); }
  }, [isOpen, reset, defaultCategory]);

  useEffect(() => {
    if (isOpen && !selectedCategory && defaultCategory) {
      setValue('category', defaultCategory, { shouldDirty: false });
    }
  }, [isOpen, selectedCategory, defaultCategory, setValue]);

  useEffect(() => {
    if (!isOpen || !isDirty) return undefined;
    const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isOpen, isDirty]);

  if (!isOpen) return null;

  const translateErr = (msg?: string) => (!msg ? tUi('validation_field_invalid') : msg.startsWith('validation_') ? tUi(msg) : msg);

  const handleInvalid = (fieldErrors: FieldErrors<ManagerAccountsExpensesAddExpenseModalFormData>) => {
    const first = FIELD_ORDER.find((entry) => Boolean(fieldErrors[entry.name]));
    const el = first ? document.getElementById(first.id) : null;
    if (!el) return;
    if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.focus();
  };

  const onSubmit = async (data: ManagerAccountsExpensesAddExpenseModalFormData) => {
    const amt = Number(data.amount);
    const trimmedVoucher = data.voucherNo?.trim() ?? '';
    const newExpense: Expense = {
      id: Date.now(),
      date: data.expenseDate?.trim() || getTodayIstDate(),
      category: data.category,
      description: data.description.trim(),
      amount: parseManagerExpensesDecimalToMinor(data.amount, 2),
      mode: data.mode,
      source: data.source || (data.mode === 'cash' ? 'petty_cash' : 'bank_direct'),
      paidBy: data.paidBy?.trim() ?? '',
      ...(trimmedVoucher ? { voucherNo: trimmedVoucher } : {}),
      ...(data.vendorName?.trim() ? { vendorName: data.vendorName.trim() } : {}),
      ...(data.receiptUrl?.trim() ? { receiptUrl: data.receiptUrl.trim() } : {}),
      ...(data.notes?.trim() ? { notes: data.notes.trim() } : {}),
    };
    const ok = await onAddExpense(newExpense, amt);
    if (ok !== false) { setShowDiscardConfirm(false); reset(buildDefaultValues(defaultCategory)); onClose(); }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-add-expense-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) requestClose(); }}
    >
      <div ref={dialogRef} tabIndex={-1} className="bg-overlay border border-border rounded-2xl shadow-dialog max-w-lg w-full max-h-[90vh] overflow-y-auto focus:outline-none">
        <div className="flex items-center justify-between p-5 border-b border-border bg-surface-highlight">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary-text border border-border flex items-center justify-center shrink-0">
              <Receipt size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h3 id="modal-add-expense-title" className="font-bold text-text-primary text-base">{tUi('record_operational_expense')}</h3>
              <p className="text-xs text-text-secondary">{tUi('log_branch_disbursement_voucher')}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={requestClose}
            aria-label={tUi('close_dialog')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {showDiscardConfirm && (
          <div role="alert" className="mx-5 mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-warning bg-warning-bg p-3">
            <span className="text-xs font-medium text-warning-text">{tUi('confirm_leave_with_unsaved_changes')}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => setShowDiscardConfirm(false)} className="min-h-11 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary hover:bg-surface-hover">
                {tUi('keep_editing')}
              </button>
              <button type="button" onClick={confirmDiscard} className="min-h-11 rounded-lg bg-danger px-3 text-xs font-semibold text-on-danger hover:opacity-90">
                {tUi('discard_changes')}
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit, handleInvalid)} className="p-5 sm:p-6 space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="expense-date-input" className="text-xs font-semibold text-text-secondary block mb-1">
                {tUi('date')} <span className="text-danger-text">*</span>
              </label>
              <input
                id="expense-date-input"
                type="date"
                max={getTodayIstDate()}
                {...register('expenseDate')}
                aria-invalid={Boolean(errors.expenseDate)}
                className={INPUT_CLASS}
              />
              {errors.expenseDate && <p className="text-xs text-danger-text mt-1" role="alert">{translateErr(errors.expenseDate.message)}</p>}
            </div>

            <div>
              <label htmlFor="expense-category-select" className="text-xs font-semibold text-text-secondary block mb-1">
                {tUi('expense_category')} <span className="text-danger-text">*</span>
              </label>
              <select id="expense-category-select" {...register('category')} disabled={categoryOptions.length === 0} aria-invalid={Boolean(errors.category)} className={`${INPUT_CLASS} cursor-pointer disabled:opacity-60`}>
                {categoryOptions.length === 0 ? (
                  <option value="">{tUi('select_category_empty')}</option>
                ) : (
                  categoryOptions.map((c) => <option key={c} value={c}>{formatCategoryLabel(c)}</option>)
                )}
              </select>
              {categoryOptions.length === 0 && (
                <p role="status" className="mt-1 rounded-lg border border-warning bg-warning-bg px-2.5 py-1.5 text-xs text-warning-text">
                  No expense categories configured yet. Ask your Admin to create at least one category in Admin Finance → Expenses before logging an expense.
                </p>
              )}
              {categoryOptions.length === 0 && <p className="text-xs text-warning-text mt-1" role="status">{tUi('no_expense_categories_configured')}</p>}
              {errors.category && <p className="text-xs text-danger-text mt-1" role="alert">{translateErr(errors.category.message)}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="expense-description-input" className="text-xs font-semibold text-text-secondary block mb-1">
              {tUi('description_purpose')} <span className="text-danger-text">*</span>
            </label>
            <input
              maxLength={MANAGER_EXPENSES_LIMITS.DESCRIPTION_MAX}
              id="expense-description-input"
              type="text"
              placeholder={tUi('expense_description_placeholder')}
              {...register('description')}
              aria-invalid={Boolean(errors.description)}
              className={INPUT_CLASS}
            />
            {errors.description && <p className="text-xs text-danger-text mt-1" role="alert">{translateErr(errors.description.message)}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="expense-amount-input" className="text-xs font-semibold text-text-secondary block mb-1">
                {tUi('amount_inr')} <span className="text-danger-text">*</span>
              </label>
              <div className="relative">
                <IndianRupee size={18} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
                <input
                  id="expense-amount-input"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  {...register('amount')}
                  aria-invalid={Boolean(errors.amount)}
                  className={`${INPUT_CLASS} pl-10 font-bold font-mono`}
                />
              </div>
              {errors.amount && <p className="text-xs text-danger-text mt-1" role="alert">{translateErr(errors.amount.message)}</p>}
            </div>

            <div>
              <label htmlFor="expense-voucher-input" className="text-xs font-semibold text-text-secondary block mb-1">
                {tUi('voucher_number')} <span className="font-normal">({tUi('optional')})</span>
              </label>
              <input
                maxLength={MANAGER_EXPENSES_LIMITS.VOUCHER_NO_MAX}
                id="expense-voucher-input"
                type="text"
                placeholder={tUi('voucher_placeholder')}
                {...register('voucherNo')}
                className={INPUT_CLASS}
              />
              {errors.voucherNo && <p className="text-xs text-danger-text mt-1" role="alert">{translateErr(errors.voucherNo.message)}</p>}
            </div>
          </div>

          <ManagerAccountsExpensesPaymentModeSelector selectedMode={selectedMode} selectedSource={selectedSource} setValue={setValue} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="expense-paidby-input" className="text-xs font-semibold text-text-secondary block mb-1">
                {tUi('disbursed_by_label')}
              </label>
              <input maxLength={MANAGER_EXPENSES_LIMITS.PAID_BY_MAX} id="expense-paidby-input" type="text" placeholder={tUi('disbursed_by_placeholder')} {...register('paidBy')} className={INPUT_CLASS} />
              {errors.paidBy && <p className="text-xs text-danger-text mt-1" role="alert">{translateErr(errors.paidBy.message)}</p>}
            </div>
            <div>
              <label htmlFor="expense-vendor-input" className="text-xs font-semibold text-text-secondary block mb-1">
                {tUi('vendor')} <span className="font-normal">({tUi('optional')})</span>
              </label>
              <input maxLength={MANAGER_EXPENSES_LIMITS.VENDOR_NAME_MAX} id="expense-vendor-input" type="text" placeholder={tUi('vendor')} {...register('vendorName')} className={INPUT_CLASS} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="expense-receipt-input" className="text-xs font-semibold text-text-secondary block mb-1">
                {tUi('receipt')} <span className="font-normal">({tUi('optional')})</span>
              </label>
              <input maxLength={MANAGER_EXPENSES_LIMITS.RECEIPT_URL_MAX} id="expense-receipt-input" type="url" placeholder="https://..." {...register('receiptUrl')} className={INPUT_CLASS} />
              {errors.receiptUrl && <p className="text-xs text-danger-text mt-1" role="alert">{translateErr(errors.receiptUrl.message)}</p>}
            </div>
            <div>
              <label htmlFor="expense-notes-input" className="text-xs font-semibold text-text-secondary block mb-1">
                {tUi('notes')} <span className="font-normal">({tUi('optional')})</span>
              </label>
              <input maxLength={MANAGER_EXPENSES_LIMITS.NOTES_MAX} id="expense-notes-input" type="text" placeholder={tUi('optional_notes')} {...register('notes')} className={INPUT_CLASS} />
            </div>
          </div>

          <div className="pt-3 border-t border-border flex flex-col-reverse sm:flex-row justify-end gap-2.5">
            <button type="button" disabled={busy} onClick={requestClose} className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-xl border border-border bg-card hover:bg-surface-hover text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50">
              {tUi('cancel')}
            </button>
            <button type="submit" disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer disabled:opacity-60">
              {busy ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <CheckCircle size={18} strokeWidth={2} aria-hidden="true" />}
              <span>{busy ? tUi('recording') : tUi('record_expense')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ManagerAccountsExpensesAddExpenseModal;
