'use client';

import { AdminMembersCouponsPreviewCard } from '@/app/frontend_admin/admin_members/members_coupons/components/AdminMembersCouponsPreviewCard';
import { ADMIN_COUPONS_EMPTY_FORM } from '@/app/frontend_admin/admin_members/members_coupons/constants/admin_members_coupons.constants';
import { createAdminCouponsFormSchema, type AdminCouponsFormValues } from '@/app/frontend_admin/admin_members/members_coupons/schemas/AdminMembersCouponsSchema';
import type { AdminCouponsCreateDialogProps } from '@/app/frontend_admin/admin_members/members_coupons/types/AdminMembersCouponsComponentTypes';
import { getAdminMembersCouponsCurrencySymbol } from '@/app/frontend_admin/admin_members/members_coupons/utils/formatAdminMembersCouponsCurrency';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, CheckCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from '@/lib/toast';

const COUPON_PRESETS = [
  { label: 'WELCOME50', code: 'WELCOME50', discount: 50, type: 'Percent' as const, maxUses: 100, desc: '50% First Admission' },
  { label: 'FLAT500', code: 'FLAT500', discount: 500, type: 'Flat' as const, maxUses: 50, desc: '500 Off Desk Plan' },
  { label: 'EXAMBOOST', code: 'EXAMBOOST', discount: 20, type: 'Percent' as const, maxUses: 200, desc: '20% Exam Prep Special' },
  { label: 'ANNUAL1000', code: 'ANNUAL1000', discount: 1000, type: 'Flat' as const, maxUses: 30, desc: '1000 Long-Term Discount' },
];

export function AdminCouponsDialog({
  open, intent, onOpenChange, onCreateDemoCoupon,
  deleteOpen = false, couponCode = '', couponUsedCount = 0, onDeleteOpenChange = () => undefined, onConfirmDelete = () => undefined,
}: AdminCouponsCreateDialogProps) {
  const t = useTranslations('ADMIN_COUPONS');
  const router = useRouter();
  const currencySymbol = getAdminMembersCouponsCurrencySymbol(useLocale());
  const { branches, selectedBranch, isAllBranches } = useAdminBranch();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);

  const branchOptions = useMemo(() => [
    { value: 'All Branches', label: 'All Branches', code: 'GLOBAL', desc: 'Valid across entire network' },
    ...branches.map((b) => ({
      value: b.name,
      label: b.name,
      code: b.code,
      desc: `${b.city || 'Campus'} Hub Exclusive`,
    })),
  ], [branches]);

  const schema = useMemo(() => createAdminCouponsFormSchema({
    codeRequired: t('VALIDATION_CODE_REQUIRED'),
    discountPositive: t('VALIDATION_DISCOUNT_POSITIVE'),
    discountPercentMax: t('VALIDATION_DISCOUNT_PERCENT_MAX'),
    typeRequired: t('VALIDATION_TYPE_REQUIRED'),
    maxUsesPositive: t('VALIDATION_MAX_USES_POSITIVE'),
    expiryRequired: t('VALIDATION_EXPIRY_REQUIRED'),
    expiryInvalid: t('VALIDATION_EXPIRY_INVALID'),
    validFromInvalid: t('VALIDATION_VALID_FROM_INVALID'),
    validFromAfterExpiry: t('VALIDATION_VALID_FROM_AFTER_EXPIRY'),
  }), [t]);

  const form = useForm<AdminCouponsFormValues>({
    resolver: zodResolver(schema),
    defaultValues: ADMIN_COUPONS_EMPTY_FORM,
  });

  const { reset, formState: { isDirty, isSubmitting, errors } } = form;

  useEffect(() => {
    if (!isDirty || !open || isSubmitting) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin || destination.href === window.location.href) return;
      event.preventDefault();
      event.stopPropagation();
      setPendingNavigation(`${destination.pathname}${destination.search}${destination.hash}`);
      setConfirmDiscard(true);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('click', handleClick, true);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('click', handleClick, true);
    };
  }, [isDirty, open, isSubmitting]);

  const requestClose = () => { if (isDirty) { setConfirmDiscard(true); return; } onOpenChange(false); };
  const discardDraft = () => {
    setConfirmDiscard(false);
    reset(ADMIN_COUPONS_EMPTY_FORM);
    const destination = pendingNavigation;
    setPendingNavigation(null);
    onOpenChange(false);
    if (destination) router.push(destination);
  };
  const codeRegistration = form.register('code');

  useEffect(() => {
    if (open) {
      const defaultBranch = !isAllBranches && selectedBranch ? selectedBranch.name : 'All Branches';
      reset({ ...ADMIN_COUPONS_EMPTY_FORM, branchApplicability: defaultBranch });
    }
  }, [open, isAllBranches, selectedBranch, reset]);

  const watchedCode = form.watch('code');
  const watchedType = form.watch('type');
  const watchedDiscount = form.watch('discount');
  const watchedMaxUses = form.watch('maxUses');
  const watchedExpiry = form.watch('expiry');
  const watchedBranch = form.watch('branchApplicability') || 'All Branches';

  const applyPreset = (preset: (typeof COUPON_PRESETS)[number]) => {
    form.setValue('code', preset.code, { shouldDirty: true, shouldValidate: true });
    form.setValue('discount', String(preset.discount), { shouldDirty: true, shouldValidate: true });
    form.setValue('type', preset.type, { shouldDirty: true, shouldValidate: true });
    form.setValue('maxUses', String(preset.maxUses), { shouldDirty: true, shouldValidate: true });
  };

  const submit = form.handleSubmit((values) => {
    if (intent === 'create') {
      onCreateDemoCoupon(schema.parse(values));
      return;
    }
    toast.info(t('DRAFT_VALIDATED_NO_PERSISTENCE'), { id: 'admin-coupons-validate-draft' });
  });

  return (
    <>
      <Dialog open={open} onOpenChange={(nextOpen) => { if (nextOpen) onOpenChange(true); else requestClose(); }}>
        <DialogContent className="max-w-2xl rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog space-y-5 max-h-[90vh] overflow-y-auto">
          <div className="border-b border-border pb-3">
            <DialogTitle className="text-lg font-bold text-text-primary flex items-center gap-2">
              <Building2 size={18} className="text-primary-text" aria-hidden="true" />
              {intent === 'create' ? t('CREATE_COUPON') : t('CREATE_DIALOG_TITLE')}
            </DialogTitle>
            <DialogDescription className="text-xs text-text-secondary mt-1">
              {intent === 'create' ? 'Create and save a discount coupon for member admissions.' : t('CREATE_DIALOG_DESCRIPTION')}
            </DialogDescription>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Quick Campaign Presets</span>
              <span className="text-xs text-text-secondary">1-click fill code & discount</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COUPON_PRESETS.map((p) => {
                const label = p.type === 'Flat' ? `FLAT ${currencySymbol}${p.discount}` : p.label;
                const desc = p.type === 'Flat' ? `${currencySymbol}${p.desc}` : p.desc;
                return (
                  <button key={p.code} type="button" onClick={() => applyPreset(p)}
                    className="rounded-lg border border-border bg-surface-highlight px-2.5 py-1 text-xs font-semibold text-text-primary hover:border-border-focus hover:bg-primary-subtle motion-safe:transition-colors">
                    <span className="font-mono font-bold text-primary-text">{label}</span>
                    <span className="text-text-secondary ms-1.5 font-normal">({desc})</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AdminMembersCouponsPreviewCard
            code={watchedCode}
            type={watchedType}
            discount={watchedDiscount}
            branch={watchedBranch}
            maxUses={watchedMaxUses}
            expiry={watchedExpiry}
          />

          <form onSubmit={submit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary" htmlFor="admin-coupon-code">{t('FIELD_CODE')}</label>
                <span className="text-xs text-danger-text font-bold">*</span>
              </div>
              <input maxLength={40} id="admin-coupon-code" name={codeRegistration.name} onBlur={codeRegistration.onBlur} ref={codeRegistration.ref}
                onChange={(e) => { e.target.value = e.target.value.toUpperCase(); void codeRegistration.onChange(e); }}
                className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm font-mono tracking-wider font-bold text-primary-text uppercase placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                placeholder="e.g. WELCOME50, DIWALI25" aria-invalid={Boolean(errors.code)} aria-describedby={errors.code ? 'admin-coupon-code-error' : undefined} autoComplete="off" />
              {typeof errors.code?.message === 'string' && <p id="admin-coupon-code-error" role="alert" className="text-xs text-danger-text font-medium">{errors.code.message}</p>}
            </div>

            <div className="rounded-xl border border-border bg-surface-highlight p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('TARGET_BRANCH_TITLE')}</span>
                <span className="text-xs text-primary-text font-medium">{t('ACTIVE_BRANCH_LABEL', { branch: watchedBranch })}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {branchOptions.map((b) => {
                  const isSelected = watchedBranch === b.value;
                  return (
                    <button key={b.value} type="button" onClick={() => form.setValue('branchApplicability', b.value, { shouldDirty: true })}
                      className={`flex flex-col text-start rounded-lg border p-2.5 motion-safe:transition-colors ${isSelected ? 'border-border-focus bg-primary-subtle text-primary-text shadow-card' : 'border-border bg-card text-text-primary hover:bg-surface-hover'}`}>
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-bold leading-tight">{b.label}</span>
                        <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-surface-highlight text-text-secondary">{b.code}</span>
                      </div>
                      <span className="text-xs text-text-secondary mt-1">{b.desc}</span>
                    </button>
                  );
                })}
              </div>
              <div className="rounded-lg border border-border-focus bg-primary-subtle p-2.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-primary-text text-xs"><Building2 size={12} aria-hidden="true" /> <span>{t('BRANCH_POLICY_TITLE')}</span></div>
                <p className="text-text-secondary text-xs leading-relaxed mt-1">
                  {watchedBranch === 'All Branches' ? t('BRANCH_POLICY_ALL') : t('BRANCH_POLICY_SINGLE', { branch: watchedBranch })}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary" htmlFor="admin-coupon-type">{t('FIELD_DISCOUNT_TYPE')}</label>
                <select id="admin-coupon-type" {...form.register('type')} className="w-full rounded-xl border border-border bg-input px-3 py-2.5 text-xs text-text-primary focus:border-border-focus focus:outline-none">
                  <option value="Flat">{t('TYPE_FLAT_LABEL')}</option>
                  <option value="Percent">{t('TYPE_PERCENT_LABEL')}</option>
                </select>
                {typeof errors.type?.message === 'string' && <p id="admin-coupon-type-error" role="alert" className="text-xs text-danger-text">{errors.type.message}</p>}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary" htmlFor="admin-coupon-discount">{t('FIELD_DISCOUNT_VALUE')}</label>
                  <span className="text-xs text-danger-text font-bold">*</span>
                </div>
                <div className="relative">
                  <span className="absolute start-3 top-2.5 text-xs font-bold text-text-secondary">{watchedType === 'Percent' ? '%' : currencySymbol}</span>
                  <input id="admin-coupon-discount" type="number" min="1" step="1" {...form.register('discount')}
                    className="w-full rounded-xl border border-border bg-input ps-7 pe-3 py-2.5 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono"
                    placeholder={watchedType === 'Percent' ? '15' : '500'} aria-invalid={Boolean(errors.discount)} />
                </div>
                {typeof errors.discount?.message === 'string' && <p id="admin-coupon-discount-error" role="alert" className="text-xs text-danger-text">{errors.discount.message}</p>}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary" htmlFor="admin-coupon-max-uses">{t('FIELD_MAX_USES')}</label>
                  <span className="text-xs text-danger-text font-bold">*</span>
                </div>
                <input id="admin-coupon-max-uses" type="number" min="1" step="1" {...form.register('maxUses')} className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono" placeholder="50" aria-invalid={Boolean(errors.maxUses)} />
                {typeof errors.maxUses?.message === 'string' && <p id="admin-coupon-max-uses-error" role="alert" className="text-xs text-danger-text">{errors.maxUses.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary" htmlFor="admin-coupon-valid-from">{t('FIELD_VALID_FROM')}</label>
                <input id="admin-coupon-valid-from" data-testid="admin_coupons-create-valid-from" type="date" {...form.register('validFrom')} className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-invalid={Boolean(errors.validFrom)} aria-describedby={errors.validFrom ? 'admin-coupon-valid-from-error' : undefined} />
                {typeof errors.validFrom?.message === 'string' && <p id="admin-coupon-valid-from-error" role="alert" className="text-xs text-danger-text">{errors.validFrom.message}</p>}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary" htmlFor="admin-coupon-expiry">{t('FIELD_EXPIRY')}</label>
                  <span className="text-xs text-danger-text font-bold">*</span>
                </div>
                <input id="admin-coupon-expiry" type="date" min={form.watch('validFrom') || undefined} {...form.register('expiry')} className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none" aria-invalid={Boolean(errors.expiry)} />
                {typeof errors.expiry?.message === 'string' && <p id="admin-coupon-expiry-error" role="alert" className="text-xs text-danger-text">{errors.expiry.message}</p>}
              </div>
            </div>

            <DialogFooter className="border-t border-border pt-4 flex items-center justify-end gap-2.5">
              <button type="button" className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors" onClick={requestClose}>{t('CANCEL')}</button>
              <button type="submit" aria-label={intent === 'create' ? t('CREATE_COUPON') : t('VALIDATE_DRAFT')} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                <CheckCircle size={15} strokeWidth={2} aria-hidden="true" />
                <span>{intent === 'create' ? t('CREATE_COUPON') : t('VALIDATE_DRAFT')}</span>
              </button>
            </DialogFooter>
          </form>

          {confirmDiscard && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-overlay-backdrop p-4" role="presentation">
              <div role="alertdialog" aria-modal="true" aria-labelledby="admin-coupon-discard-title" className="w-full max-w-md rounded-xl border border-warning bg-overlay p-6 shadow-dialog">
                <h3 id="admin-coupon-discard-title" className="text-sm font-bold text-warning-text">{t('UNSAVED_CHANGES_TITLE')}</h3>
                <p className="mt-2 text-xs text-text-primary">{t('UNSAVED_CHANGES_DESCRIPTION')}</p>
                <div className="mt-4 flex justify-end gap-2">
                  <button type="button" className="min-h-11 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover" onClick={() => { setConfirmDiscard(false); setPendingNavigation(null); }}>{t('KEEP_EDITING')}</button>
                  <button type="button" className="min-h-11 rounded-lg bg-danger px-3 py-2 text-xs font-semibold text-on-danger hover:opacity-90" onClick={discardDraft}>{t('DISCARD_CHANGES')}</button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={onDeleteOpenChange}>
        <DialogContent className="space-y-5">
          <div className="space-y-2">
            <DialogTitle>{t('DELETE_DIALOG_TITLE')}</DialogTitle>
            <DialogDescription>{t('DELETE_DIALOG_DESCRIPTION', { code: couponCode })}</DialogDescription>
            {couponUsedCount > 0 && (
              <div role="alert" data-testid="admin_coupons-delete-used-warning" className="rounded-xl border border-warning bg-warning-bg p-3 text-xs font-medium text-warning-text">
                {typeof t.has === 'function' && t.has('DELETE_USED_WARNING')
                  ? t('DELETE_USED_WARNING', { count: couponUsedCount })
                  : `Warning: This coupon has already been redeemed ${couponUsedCount} time(s). Deleting it removes the code from active management while keeping past redemption records.`}
              </div>
            )}
          </div>
          <DialogFooter className="border-t border-border pt-4">
            <button type="button" className="min-h-11 rounded-md border border-border px-4 py-2 text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={() => onDeleteOpenChange(false)}>{t('CANCEL')}</button>
            <button type="button" aria-label={t('CONFIRM_DEMO_DELETE')} className="min-h-11 rounded-md bg-danger px-4 py-2 font-medium text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={onConfirmDelete}>
              Delete Coupon
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export type { AdminCouponsCreateDialogProps };
