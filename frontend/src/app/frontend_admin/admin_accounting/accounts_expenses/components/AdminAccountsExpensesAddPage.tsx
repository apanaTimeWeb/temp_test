'use client';
// RESPONSIBILITY: Owns the add-expense form and protects unsubmitted changes.

import { ADMIN_ACCOUNTS_EXPENSES_ROUTES } from '@/app/frontend_admin/admin_accounting/accounts_expenses/config/admin_accounts_expenses.url_config';
import {
  ADMIN_ACCOUNTING_EXPENSE_CATEGORIES,
  ADMIN_ACCOUNTING_EXPENSES_AUTO_APPROVAL_LIMIT_BY_CURRENCY,
  resolveExpenseAutoApprovalLimitMinor,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/constants/admin_accounts_expenses.constants';
import { useAdminAccountsExpensesUnsavedChangesGuard } from '@/app/frontend_admin/admin_accounting/accounts_expenses/hooks/useAdminAccountsExpensesUnsavedChangesGuard';
import { createAdminAccountingExpenseFormSchema,type AdminAccountingExpense,type AdminAccountingExpenseFormValues,type AdminAccountingExpenseValidationKey } from '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import type {
  AdminAccountsExpensesAddPageProps,
  ExpenseCategoryOption,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/types/AdminAccountsExpensesComponentTypes';
import {
  formatAdminAccountingCurrency,
  resolveSafeExpenseCurrency,
  toAdminAccountingMinorUnits,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/AdminAccountsExpensesFormatCurrency';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { getCurrentUser } from '@/lib/auth';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AdminAccountsExpensesCategoryModal } from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesCategoryModal';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';


const CATEGORY_LABEL_KEYS: Readonly<Record<string, string>> = {
  Electricity: 'CATEGORY_ELECTRICITY', Utilities: 'CATEGORY_UTILITIES', Maintenance: 'CATEGORY_MAINTENANCE',
  Stationery: 'CATEGORY_STATIONERY', Internet: 'CATEGORY_INTERNET', Cleaning: 'CATEGORY_CLEANING',
  Miscellaneous: 'CATEGORY_MISCELLANEOUS', Rent: 'CATEGORY_RENT', Salary: 'CATEGORY_SALARY',
};

export default function AdminAccountsExpensesAddPage({ onSaveExpense, onCancel, categoryOptions, defaultCurrency = 'INR' }: AdminAccountsExpensesAddPageProps) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSE_ADD');
  const { branches, selectedBranch, isAllBranches } = useAdminBranch();
  const user = getCurrentUser('admin');
  const categoryScope = useMemo(() => ({ libraryId: (selectedBranch as { libraryId?: string } | null)?.libraryId ?? user?.libraryId ?? null, branchId: !isAllBranches && selectedBranch?.id ? selectedBranch.id : null, userId: user?.userId ?? null, ...(user?.role ? { role: user.role } : {}) }), [selectedBranch, isAllBranches, user?.libraryId, user?.userId, user?.role]);
  const resolvedCategories = useMemo<readonly ExpenseCategoryOption[]>(() => (categoryOptions && categoryOptions.length > 0 ? categoryOptions : ADMIN_ACCOUNTING_EXPENSE_CATEGORIES.map((name): ExpenseCategoryOption => ({ name, isDefault: true }))), [categoryOptions]);
  const defaultBranchName = selectedBranch?.name ?? branches[0]?.name ?? '';
  const [selectedCurrency, setSelectedCurrency] = useState(() => resolveSafeExpenseCurrency(defaultCurrency));
  const currencyTouchedRef = useRef(false);
  useEffect(() => { if (!currencyTouchedRef.current) setSelectedCurrency(resolveSafeExpenseCurrency(defaultCurrency)); }, [defaultCurrency]);
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const schema = useMemo(() => createAdminAccountingExpenseFormSchema((key: AdminAccountingExpenseValidationKey) => t(key)), [t]);
  const now = new Date();
  const todayLocalIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const form = useForm<AdminAccountingExpenseFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      date: todayLocalIso,
      category: resolvedCategories[0]?.name ?? ADMIN_ACCOUNTING_EXPENSE_CATEGORIES[0],
      categoryId: resolvedCategories[0]?.id,
      description: '',
      amount: 0,
      paidBy: '',
      mode: 'cash',
      notes: '',
      branchName: defaultBranchName,
      vendorName: '',
      isPettyCashRequest: false,
    },
    mode: 'onBlur',
  });
  const currentBranchName = form.watch('branchName');
  const currentCategory = form.watch('category');
  useEffect(() => {
    if (!currentBranchName && defaultBranchName) {
      form.setValue('branchName', defaultBranchName, { shouldDirty: false });
    }
  }, [currentBranchName, defaultBranchName, form]);
  useEffect(() => {
    if (form.formState.dirtyFields.category || !resolvedCategories.length) return;
    const match = resolvedCategories.find((c) => c.name.toLowerCase() === currentCategory.toLowerCase()) ?? resolvedCategories[0];
    if (match && (match.name !== currentCategory || match.id !== form.getValues('categoryId'))) {
      form.setValue('category', match.name, { shouldDirty: false });
      form.setValue('categoryId', match.id, { shouldDirty: false });
    }
  }, [resolvedCategories, currentCategory, form]);
  const handleBlockedNavigation = useCallback((href: string) => {
    setPendingHref(href);
    setShowDiscardDialog(true);
  }, []);
  useAdminAccountsExpensesUnsavedChangesGuard(form.formState.isDirty, handleBlockedNavigation);

  const requestCancel = () => {
    if (form.formState.isDirty) {
      setPendingHref(ADMIN_ACCOUNTS_EXPENSES_ROUTES.route);
      setShowDiscardDialog(true);
      return;
    }
    onCancel();
  };

  const autoApprovalLimitMinor = resolveExpenseAutoApprovalLimitMinor(selectedCurrency);
  const supportedCurrencies = useMemo(() => {
    const base = Object.keys(ADMIN_ACCOUNTING_EXPENSES_AUTO_APPROVAL_LIMIT_BY_CURRENCY);
    return base.includes(selectedCurrency) ? base : [selectedCurrency, ...base];
  }, [selectedCurrency]);
  const isPettyCashChecked = Boolean(form.watch('isPettyCashRequest'));
  const showGovernanceWarning = isPettyCashChecked;
  const formattedLimit = formatAdminAccountingCurrency(autoApprovalLimitMinor, locale, selectedCurrency);

  const handleSave = form.handleSubmit(async (values) => {
    const amountMinor = toAdminAccountingMinorUnits(values.amount, selectedCurrency, locale);
    const matchedCat = resolvedCategories.find((c) => c.name.toLowerCase() === values.category.toLowerCase());
    const newExpense: AdminAccountingExpense = {
      id: Date.now(),
      date: values.date,
      category: matchedCat?.name ?? values.category,
      categoryId: matchedCat?.id ?? values.categoryId ?? null,
      categoryColor: matchedCat?.color ?? null,
      description: values.description,
      amount: amountMinor,
      currency: selectedCurrency,
      paidBy: values.paidBy,
      mode: values.mode,
      notes: values.notes,
      status: values.isPettyCashRequest ? 'PENDING_APPROVAL' : 'APPROVED',
      branchName: values.branchName || defaultBranchName || undefined,
      requestedBy: values.paidBy,
      vendorName: values.vendorName || undefined,
      isPettyCashRequest: Boolean(values.isPettyCashRequest),
    };
    const saved = await onSaveExpense(newExpense);
    if (saved === false) return;
    form.reset(values);
    router.push(ADMIN_ACCOUNTS_EXPENSES_ROUTES.route);
  });

  const discardAndNavigate = () => {
    form.reset();
    setShowDiscardDialog(false);
    const nextHref = pendingHref;
    setPendingHref(null);
    if (nextHref) router.push(nextHref);
    else onCancel();
  };

  return (
    <div className="mx-auto w-full max-w-xl space-y-6">
      <div><h1 className="text-2xl sm:text-3xl font-bold text-text-primary">{t('TITLE')}</h1><p className="mt-2 text-sm text-text-secondary">{t('SUBTITLE')}</p></div>
      <form className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-card" onSubmit={handleSave} noValidate>
        <div>
          <label className="block text-sm font-medium text-text-secondary" htmlFor="expense-branch">{t('BRANCH')}</label>
          <div className="mt-1">
            <SearchableCombobox
              id="expense-branch"
              options={branches.map((branch) => ({ value: branch.name, label: branch.name }))}
              value={form.watch('branchName')}
              onChange={(val) => form.setValue('branchName', val, { shouldDirty: true, shouldValidate: true })}
              placeholder={t('BRANCH_PLACEHOLDER')}
              searchPlaceholder={t('BRANCH_SEARCH_PLACEHOLDER')}
              clearable={false}
              countLabel={t('BRANCH_COUNT_LABEL')}
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary" htmlFor="expense-date">{t('DATE')}</label>
          <input id="expense-date" type="date" required aria-invalid={Boolean(form.formState.errors.date)} aria-describedby={form.formState.errors.date ? 'expense-date-error' : undefined} className={`mt-1 min-h-11 w-full rounded-md border bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${form.formState.errors.date ? 'border-danger' : 'border-border-input'}`} {...form.register('date')} />
          {form.formState.errors.date && <p id="expense-date-error" role="alert" className="mt-1 text-xs text-danger-text">{form.formState.errors.date.message}</p>}
        </div>
        <div>
          <div className="flex items-center justify-between gap-2">
            <label className="block text-sm font-medium text-text-secondary" htmlFor="expense-category">{t('CATEGORY')}</label>
            <AdminAccountsExpensesCategoryModal defaultCurrency={selectedCurrency} scope={categoryScope} onCreated={(cat) => { form.setValue('category', cat.name, { shouldDirty: true, shouldValidate: true }); form.setValue('categoryId', cat.id, { shouldDirty: true }); }} />
          </div>
          <div className="mt-1">
            <SearchableCombobox
              id="expense-category"
              options={resolvedCategories.map((cat): ComboboxOption => {
                const labelKey = CATEGORY_LABEL_KEYS[cat.name];
                return {
                  value: cat.name,
                  label: labelKey && typeof t.has === 'function' && t.has(labelKey) ? t(labelKey) : cat.name,
                };
              })}
              value={form.watch('category')}
              onChange={(val) => {
                const matched = resolvedCategories.find((c) => c.name === val);
                form.setValue('category', val, { shouldDirty: true, shouldValidate: true });
                form.setValue('categoryId', matched?.id, { shouldDirty: true });
              }}
              placeholder={t('CATEGORY_PLACEHOLDER')}
              searchPlaceholder={t('CATEGORY_SEARCH_PLACEHOLDER')}
              clearable={false}
              countLabel={t('CATEGORY_COUNT_LABEL')}
              aria-invalid={Boolean(form.formState.errors.category)}
              aria-describedby={form.formState.errors.category ? 'expense-category-error' : undefined}
            />
          </div>
          {form.formState.errors.category && <p id="expense-category-error" role="alert" className="mt-1 text-xs text-danger-text">{form.formState.errors.category.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary" htmlFor="expense-description">{t('DESCRIPTION')}</label>
          <input maxLength={255} id="expense-description" placeholder={t('DESCRIPTION_PLACEHOLDER')} required aria-invalid={Boolean(form.formState.errors.description)} aria-describedby={form.formState.errors.description ? 'expense-description-error' : undefined} className={`mt-1 min-h-11 w-full rounded-md border bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${form.formState.errors.description ? 'border-danger' : 'border-border-input'}`} {...form.register('description')} />
          {form.formState.errors.description && <p id="expense-description-error" role="alert" className="mt-1 text-xs text-danger-text">{form.formState.errors.description.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary" htmlFor="expense-vendor">{t('VENDOR')}</label>
          <input maxLength={120} id="expense-vendor" placeholder={t('VENDOR_PLACEHOLDER')} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" {...form.register('vendorName')} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-medium text-text-secondary" htmlFor="expense-currency">{t('CURRENCY')}</label>
            <select id="expense-currency" value={selectedCurrency} onChange={(e) => { currencyTouchedRef.current = true; setSelectedCurrency(resolveSafeExpenseCurrency(e.target.value)); }} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
              {supportedCurrencies.map((code) => <option key={code} value={code}>{code}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-text-secondary" htmlFor="expense-amount">{t('AMOUNT_WITH_CURRENCY', { currency: selectedCurrency })}</label>
            <input id="expense-amount" type="number" min="0.01" step="0.01" required aria-invalid={Boolean(form.formState.errors.amount)} aria-describedby={form.formState.errors.amount ? 'expense-amount-error' : undefined} className={`mt-1 min-h-11 w-full rounded-md border bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${form.formState.errors.amount ? 'border-danger' : 'border-border-input'}`} {...form.register('amount', { valueAsNumber: true })} />
            {form.formState.errors.amount && <p id="expense-amount-error" role="alert" className="mt-1 text-xs text-danger-text">{form.formState.errors.amount.message}</p>}
          </div>
        </div>
        {showGovernanceWarning && (
          <div role="note" data-testid="expense-approval-threshold-banner" className="flex items-start gap-2.5 rounded-lg border border-warning bg-warning-bg p-3 text-xs text-warning-text">
            <ShieldAlert className="h-4 w-4 shrink-0 text-warning-text" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="font-semibold text-warning-text">
                {autoApprovalLimitMinor === 0
                  ? t('APPROVAL_GOVERNANCE_ZERO_TITLE', { currency: selectedCurrency })
                  : t('APPROVAL_GOVERNANCE_TITLE', { limit: formattedLimit })}
              </p>
              <p className="text-xs text-warning-text">
                {autoApprovalLimitMinor === 0
                  ? t('APPROVAL_GOVERNANCE_ZERO_DESC', { currency: selectedCurrency })
                  : t('APPROVAL_GOVERNANCE_DESC', { limit: formattedLimit })}
              </p>
            </div>
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-text-secondary" htmlFor="expense-paid-by">{t('PAID_BY')}</label>
          <input maxLength={120} id="expense-paid-by" placeholder={t('PAID_BY_PLACEHOLDER')} required aria-invalid={Boolean(form.formState.errors.paidBy)} aria-describedby={form.formState.errors.paidBy ? 'expense-paid-by-error' : undefined} className={`mt-1 min-h-11 w-full rounded-md border bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${form.formState.errors.paidBy ? 'border-danger' : 'border-border-input'}`} {...form.register('paidBy')} />
          {form.formState.errors.paidBy && <p id="expense-paid-by-error" role="alert" className="mt-1 text-xs text-danger-text">{form.formState.errors.paidBy.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary" htmlFor="expense-mode">{t('PAYMENT_MODE')}</label>
          <select id="expense-mode" className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" {...form.register('mode')}>
            <option value="cash">{t('MODE_CASH')}</option><option value="upi">{t('MODE_UPI')}</option><option value="card">{t('MODE_CARD')}</option><option value="bank">{t('MODE_BANK')}</option>
          </select>
        </div>
        <label className="flex min-h-11 items-start gap-2.5 rounded-lg border border-border bg-surface-highlight p-3 text-xs text-text-primary cursor-pointer">
          <input id="expense-petty-cash" type="checkbox" className="mt-0.5 h-4 w-4 rounded border-border accent-primary" {...form.register('isPettyCashRequest')} />
          <span>
            <strong className="block font-semibold">{typeof t.has === 'function' && t.has('PETTY_CASH_REQUEST_LABEL') ? t('PETTY_CASH_REQUEST_LABEL') : 'Submit as Petty Cash Request'}</strong>
            <span className="text-text-secondary">{typeof t.has === 'function' && t.has('PETTY_CASH_REQUEST_HINT') ? t('PETTY_CASH_REQUEST_HINT') : 'Routes this expense to Pending Approval instead of direct posting.'}</span>
          </span>
        </label>
        <div>
          <label className="block text-sm font-medium text-text-secondary" htmlFor="expense-notes">{t('NOTES')}</label>
          <textarea maxLength={2000} id="expense-notes" rows={2} className="mt-1 min-h-20 w-full rounded-md border border-border bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" {...form.register('notes')} />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button type="button" className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={requestCancel}>{t('CANCEL')}</button>
          <button type="submit" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-60" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />}
            {form.formState.isSubmitting ? t('SAVING') : t('SAVE_EXPENSE')}
          </button>
        </div>
      </form>
      <Dialog open={showDiscardDialog} onOpenChange={(open) => { setShowDiscardDialog(open); if (!open) setPendingHref(null); }}>
        <DialogContent className="space-y-4">
          <DialogTitle>{t('UNSAVED_CHANGES_TITLE')}</DialogTitle>
          <DialogDescription>{t('UNSAVED_CHANGES_DESCRIPTION')}</DialogDescription>
          <DialogFooter>
            <button type="button" className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={() => { setShowDiscardDialog(false); setPendingHref(null); }}>{t('KEEP_EDITING')}</button>
            <button type="button" className="min-h-11 rounded-md bg-danger px-4 py-2 text-sm font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={discardAndNavigate}>{t('DISCARD_CHANGES')}</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
