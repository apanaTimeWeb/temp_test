'use client';

import type { AdminSettingsBranchQuota } from '@/app/frontend_admin/admin_settings/settings_branches/types/AdminSettingsBranchesTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const BRANCH_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{1,29}$/;

function createBranchCreateSchema(msgs: {
  nameRequired: string;
  cityRequired: string;
  codeInvalid: string;
  phoneInvalid: string;
  emailInvalid: string;
}) {
  return z.object({
    name: z.string().trim().min(1, msgs.nameRequired).max(100),
    code: z.string().trim().max(30).refine((v) => !v || BRANCH_CODE_PATTERN.test(v), msgs.codeInvalid),
    city: z.string().trim().min(1, msgs.cityRequired).max(100),
    manager: z.string().trim().max(120),
    phone: z.string().trim().max(32).refine((value) => {
      if (!value) return true;
      const digits = value.replace(/\D/g, '');
      return digits.length >= 8 && digits.length <= 15 && /^[+()\d.\s-]+$/.test(value);
    }, msgs.phoneInvalid),
    email: z.string().trim().max(254).refine((value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), msgs.emailInvalid),
    address: z.string().trim().max(1000).optional().default(''),
    timing: z.string().trim().max(120),
    totalCapacity: z.coerce.number().int().min(0).max(50000),
    lockerCapacity: z.coerce.number().int().min(0).max(10000).optional().default(0),
    status: z.enum(['Active', 'Inactive']),
  });
}

export type AdminBranchCreateFormValues = z.infer<ReturnType<typeof createBranchCreateSchema>>;

interface AdminSettingsBranchesCreateModalProps {
  open: boolean;
  isSaving?: boolean;
  quota?: AdminSettingsBranchQuota | null;
  serverValidationErrors?: ReadonlyArray<{ field: string; message: string }>;
  onClose: () => void;
  onCreate: (values: AdminBranchCreateFormValues) => void;
}

const DEFAULT_VALUES: AdminBranchCreateFormValues = {
  name: '',
  code: '',
  city: '',
  manager: '',
  phone: '',
  email: '',
  address: '',
  timing: '06:00 AM - 11:00 PM',
  totalCapacity: 60,
  lockerCapacity: 0,
  status: 'Active',
};

export function AdminSettingsBranchesCreateModal({
  open,
  isSaving = false,
  quota,
  serverValidationErrors,
  onClose,
  onCreate,
}: AdminSettingsBranchesCreateModalProps) {
  const t = useTranslations('ADMIN_BRANCHES');
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [lockerCapacityStr, setLockerCapacityStr] = useState('0');
  const stayEditingBtnRef = useRef<HTMLButtonElement>(null);
  const tOr = useCallback(
    (key: string, fallback: string) =>
      typeof (t as { has?: (k: string) => boolean }).has === 'function' && (t as { has: (k: string) => boolean }).has(key)
        ? t(key)
        : fallback,
    [t],
  );
  const schema = useMemo(
    () =>
      createBranchCreateSchema({
        nameRequired: tOr('VALIDATION_NAME_REQUIRED', 'Branch name is required'),
        cityRequired: tOr('VALIDATION_CITY_REQUIRED', 'City is required'),
        codeInvalid: tOr('VALIDATION_CODE_INVALID', 'Use 2–30 letters, numbers, hyphen, or underscore'),
        phoneInvalid: tOr('VALIDATION_PHONE_INVALID', 'Enter a valid phone number (8–15 digits)'),
        emailInvalid: tOr('VALIDATION_EMAIL_INVALID', 'Enter a valid email address'),
      }),
    [tOr],
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors, isDirty },
  } = useForm<AdminBranchCreateFormValues>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    if (open) {
      reset(DEFAULT_VALUES);
      setLockerCapacityStr(String(DEFAULT_VALUES.lockerCapacity));
      setConfirmDiscardOpen(false);
    }
  }, [open, reset]);

  useEffect(() => {
    if (!open || !isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, open]);

  useEffect(() => {
    if (!serverValidationErrors?.length) return;
    const fieldMap: Record<string, keyof AdminBranchCreateFormValues> = {
      name: 'name',
      code: 'code',
      city: 'city',
      managerName: 'manager',
      manager: 'manager',
      timingLabel: 'timing',
      workingHours: 'timing',
      timing: 'timing',
      phone: 'phone',
      supportPhone: 'phone',
      email: 'email',
      supportEmail: 'email',
      address: 'address',
      totalCapacity: 'totalCapacity',
      status: 'status',
    };
    for (const item of serverValidationErrors) {
      const target = fieldMap[item.field];
      if (target) setError(target, { type: 'server', message: item.message });
    }
  }, [serverValidationErrors, setError]);

  useEffect(() => {
    if (confirmDiscardOpen) stayEditingBtnRef.current?.focus();
  }, [confirmDiscardOpen]);

  const handleRequestClose = () => {
    if (isSaving) return;
    if (confirmDiscardOpen) { setConfirmDiscardOpen(false); return; }
    if (isDirty) { setConfirmDiscardOpen(true); return; }
    onClose();
  };

  const handleConfirmDiscard = () => {
    setConfirmDiscardOpen(false);
    reset(DEFAULT_VALUES);
    onClose();
  };

  const currentStatus = watch('status');

  const submitForm = handleSubmit((values) => {
    onCreate({ ...values, code: values.code.trim().toUpperCase() });
  });

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) handleRequestClose(); }}>
      <DialogContent className="max-w-xl rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog">
        <DialogHeader className="border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-border-focus bg-primary-subtle p-2 text-primary-text">
              <Building2 size={22} aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-text-primary">
                {tOr('MODAL_CREATE_TITLE', 'Add New Branch')}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-text-secondary">
                {quota && !quota.isUnlimited && quota.limit !== null
                  ? typeof (t as { has?: (k: string) => boolean }).has === 'function' && (t as { has: (k: string) => boolean }).has('MODAL_CREATE_DESC_QUOTA')
                    ? t('MODAL_CREATE_DESC_QUOTA', { used: quota.used, limit: quota.limit })
                    : `Create a new branch under your active plan (${quota.used}/${quota.limit} used).`
                  : tOr('MODAL_CREATE_DESC', 'Create a new branch with its operational timings, seating capacity, and contact details.')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={submitForm} noValidate className={confirmDiscardOpen ? 'hidden' : 'space-y-4 pt-4'}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="admin-branch-create-name" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('BRANCH_NAME_LABEL')} *
              </label>
              <input id="admin-branch-create-name" maxLength={100} type="text" {...register('name')} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'admin-branch-create-name-err' : undefined} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_BRANCH_NAME', 'e.g. Downtown Central')} />
              {errors.name && <p id="admin-branch-create-name-err" role="alert" className="mt-1 text-xs text-danger-text">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-create-code" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('BRANCH_CODE_LABEL')}
              </label>
              <input id="admin-branch-create-code" maxLength={30} type="text" {...register('code')} aria-invalid={Boolean(errors.code)} aria-describedby={errors.code ? 'admin-branch-create-code-err' : 'admin-branch-create-code-hint'} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 font-mono text-sm uppercase text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_BRANCH_CODE', 'e.g. DT-CEN')} />
              {errors.code ? (
                <p id="admin-branch-create-code-err" role="alert" className="mt-1 text-xs text-danger-text">{errors.code.message}</p>
              ) : (
                <p id="admin-branch-create-code-hint" className="mt-1 text-xs text-text-secondary">{tOr('BRANCH_CODE_AUTO_HINT', 'Optional — auto-generated if left blank.')}</p>
              )}
            </div>

            <div>
              <label htmlFor="admin-branch-create-city" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {tOr('CITY_LABEL', 'City')} *
              </label>
              <input id="admin-branch-create-city" maxLength={100} type="text" {...register('city')} aria-invalid={Boolean(errors.city)} aria-describedby={errors.city ? 'admin-branch-create-city-err' : undefined} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_CITY', 'e.g. Varanasi')} />
              {errors.city && <p id="admin-branch-create-city-err" role="alert" className="mt-1 text-xs text-danger-text">{errors.city.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-create-manager" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('MANAGER_LABEL')}
              </label>
              <input id="admin-branch-create-manager" maxLength={120} type="text" {...register('manager')} aria-invalid={Boolean(errors.manager)} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_MANAGER', 'e.g. Branch Manager Name')} />
              {errors.manager && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.manager.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-create-phone" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('PHONE_LABEL')}
              </label>
              <input id="admin-branch-create-phone" maxLength={32} type="tel" inputMode="tel" {...register('phone', { onChange: (e) => { e.target.value = e.target.value.replace(/[^0-9+\-.\s()]/g, ''); } })} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'admin-branch-create-phone-err' : undefined} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_PHONE', 'e.g. +91 9876543210')} />
              {errors.phone && <p id="admin-branch-create-phone-err" role="alert" className="mt-1 text-xs text-danger-text">{errors.phone.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-create-email" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('EMAIL_LABEL')}
              </label>
              <input id="admin-branch-create-email" maxLength={254} type="email" {...register('email')} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'admin-branch-create-email-err' : undefined} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_EMAIL', 'e.g. central@library.org')} />
              {errors.email && <p id="admin-branch-create-email-err" role="alert" className="mt-1 text-xs text-danger-text">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-create-timing" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('TIMINGS_LABEL')}
              </label>
              <input id="admin-branch-create-timing" maxLength={120} type="text" {...register('timing')} aria-invalid={Boolean(errors.timing)} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_TIMING', 'e.g. 06:00 AM - 11:00 PM')} />
              {errors.timing && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.timing.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-create-capacity" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('CAPACITY_LABEL')}
              </label>
              <input id="admin-branch-create-capacity" type="number" min="0" max="50000" step="1" {...register('totalCapacity')} aria-invalid={Boolean(errors.totalCapacity)} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_CAPACITY', 'e.g. 150')} />
              {errors.totalCapacity && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.totalCapacity.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-create-locker-capacity" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {tOr('LOCKER_CAPACITY_LABEL', 'Locker Capacity')} <span className="font-normal normal-case text-text-secondary">{tOr('LOCKER_CAPACITY_HINT', '(0 = No Limit)')}</span>
              </label>
              <input
                id="admin-branch-create-locker-capacity"
                data-testid="admin-branch-create-locker-capacity"
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={lockerCapacityStr}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 5);
                  setLockerCapacityStr(digits);
                  setValue('lockerCapacity', digits === '' ? 0 : Math.min(10000, Number(digits)), { shouldDirty: true, shouldValidate: true });
                }}
                aria-invalid={Boolean(errors.lockerCapacity)}
                className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                placeholder={tOr('PLACEHOLDER_LOCKER_CAPACITY', 'e.g. 40 (0 = unlimited)')}
              />
              {errors.lockerCapacity && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.lockerCapacity.message}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="admin-branch-create-address" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('ADDRESS_LABEL')}
              </label>
              <textarea id="admin-branch-create-address" maxLength={1000} rows={2} {...register('address')} aria-invalid={Boolean(errors.address)} className="w-full resize-none rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_ADDRESS', 'e.g. 123 Main Street, Central Plaza, City')} />
              {errors.address && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.address.message}</p>}
            </div>

            <div className="sm:col-span-2">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('STATUS_LABEL')}
              </span>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input type="radio" name="createBranchStatus" value="Active" checked={currentStatus === 'Active'} onChange={() => setValue('status', 'Active', { shouldDirty: true })} className="accent-primary" />
                  <span className="text-sm font-medium text-success-text">{t('STATUS_ACTIVE_OPTION')}</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input type="radio" name="createBranchStatus" value="Inactive" checked={currentStatus === 'Inactive'} onChange={() => setValue('status', 'Inactive', { shouldDirty: true })} className="accent-danger" />
                  <span className="text-sm font-medium text-danger-text">{t('STATUS_INACTIVE_OPTION')}</span>
                </label>
              </div>
            </div>
          </div>

          <DialogFooter className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <button type="button" onClick={handleRequestClose} className="min-h-11 cursor-pointer rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">
              {t('CANCEL')}
            </button>
            <button type="submit" disabled={isSaving} data-testid="admin-create-branch-submit-button" className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:opacity-50">
              <Plus size={15} aria-hidden="true" />
              <span>{tOr('CREATE_BRANCH_SUBMIT', 'Create Branch')}</span>
            </button>
          </DialogFooter>
        </form>

        {confirmDiscardOpen && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-overlay-backdrop p-4" role="presentation">
            <div role="alertdialog" aria-modal="true" aria-labelledby="admin-branch-create-discard-title" aria-describedby="admin-branch-create-discard-desc" className="w-full max-w-md space-y-4 rounded-xl border border-warning bg-overlay p-5 shadow-dialog">
              <div>
                <h3 id="admin-branch-create-discard-title" className="text-sm font-bold text-warning-text">{tOr('UNSAVED_CHANGES_TITLE', 'Discard unsaved branch changes?')}</h3>
                <p id="admin-branch-create-discard-desc" className="mt-1 text-sm text-text-primary">{tOr('UNSAVED_CHANGES_DESCRIPTION', 'You have unsaved changes. Are you sure you want to leave? Your changes will be lost.')}</p>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <button ref={stayEditingBtnRef} type="button" onClick={() => setConfirmDiscardOpen(false)} className="min-h-11 cursor-pointer rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">{tOr('UNSAVED_CHANGES_STAY', 'Keep Editing')}</button>
                <button type="button" onClick={handleConfirmDiscard} className="min-h-11 cursor-pointer rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">{tOr('UNSAVED_CHANGES_LEAVE', 'Discard Changes')}</button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
