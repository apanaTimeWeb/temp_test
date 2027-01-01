'use client';

import { useAdminSettingsBranchManagerOptions } from '@/app/frontend_admin/admin_settings/settings_branches/hooks/useAdminSettingsBranchManagerOptions';
import type { AdminSettingsBranchRecord } from '@/app/frontend_admin/admin_settings/settings_branches/types/AdminSettingsBranchesTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

function createBranchEditSchema(phoneMsg: string, emailMsg: string) {
  return z.object({
    name: z.string().trim().max(100),
    code: z.string().trim().max(30),
    manager: z.string().max(120),
    phone: z.string().trim().max(32).refine((value) => {
      if (!value) return true;
      const digits = value.replace(/\D/g, '');
      return digits.length >= 8 && digits.length <= 15 && /^[+()\d.\s-]+$/.test(value);
    }, phoneMsg),
    email: z.string().trim().max(254).refine((value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), emailMsg),
    address: z.string().trim().max(1000).optional().default(''),
    timing: z.string().max(120),
    totalCapacity: z.coerce.number().int().min(0).max(50000),
    lockerCapacity: z.coerce.number().int().min(0).max(10000).optional().default(0),
    status: z.enum(['Active', 'Inactive']),
  });
}

export type AdminBranchEditFormValues = z.infer<ReturnType<typeof createBranchEditSchema>>;

interface AdminSettingsBranchesEditModalProps {
  branch: AdminSettingsBranchRecord | null;
  open: boolean;
  isSaving?: boolean;
  serverValidationErrors?: ReadonlyArray<{ field: string; message: string }>;
  serverErrorMessage?: string | null;
  onClose: () => void;
  onSave: (branchId: string, values: AdminBranchEditFormValues) => void;
}

const cleanDisplayValue = (val?: string | null) => (!val || val === '—' || val === '-' ? '' : val);

export function AdminSettingsBranchesEditModal({
  branch,
  open,
  isSaving = false,
  serverValidationErrors,
  serverErrorMessage,
  onClose,
  onSave,
}: AdminSettingsBranchesEditModalProps) {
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
  const branchEditSchema = useMemo(
    () =>
      createBranchEditSchema(
        tOr('VALIDATION_PHONE_INVALID', 'Enter a valid phone number (8–15 digits)'),
        tOr('VALIDATION_EMAIL_INVALID', 'Enter a valid email address'),
      ),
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
  } = useForm<AdminBranchEditFormValues>({
    resolver: zodResolver(branchEditSchema),
    defaultValues: { name: '', code: '', manager: '', phone: '', email: '', address: '', timing: '06:00 AM - 11:00 PM', totalCapacity: 100, lockerCapacity: 0, status: 'Active' },
  });

  useEffect(() => {
    if (!branch) return;
    reset({
      name: branch.name ?? '',
      code: branch.code ?? '',
      manager: cleanDisplayValue(branch.manager),
      phone: cleanDisplayValue(branch.phone),
      email: cleanDisplayValue(branch.email),
      address: cleanDisplayValue(branch.address),
      timing: cleanDisplayValue(branch.timing),
      totalCapacity: Number.isFinite(Number(branch.totalCapacity)) ? Number(branch.totalCapacity) : 0,
      lockerCapacity: Number.isFinite(Number(branch.lockerCapacity)) ? Number(branch.lockerCapacity) : 0,
      status: branch.status === 'Inactive' ? 'Inactive' : 'Active',
    });
    setLockerCapacityStr(String(Number.isFinite(Number(branch.lockerCapacity)) ? Number(branch.lockerCapacity) : 0));
  }, [branch, reset]);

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
    const fieldMap: Record<string, keyof AdminBranchEditFormValues> = {
      managerName: 'manager', manager: 'manager',
      timingLabel: 'timing', workingHours: 'timing', timing: 'timing',
      phone: 'phone', supportPhone: 'phone',
      email: 'email', supportEmail: 'email',
      address: 'address', totalCapacity: 'totalCapacity', lockerCapacity: 'lockerCapacity', status: 'status',
    };
    for (const item of serverValidationErrors) {
      const target = fieldMap[item.field];
      if (target) setError(target, { type: 'server', message: item.message });
    }
  }, [serverValidationErrors, setError]);

  useEffect(() => {
    if (!open) setConfirmDiscardOpen(false);
  }, [open]);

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
    reset();
    onClose();
  };

  const currentStatus = watch('status');
  const currentManager = watch('manager');
  const { options: managerOptions } = useAdminSettingsBranchManagerOptions(branch?.id, open);
  const hasCurrentManagerInOptions = useMemo(
    () => !currentManager.trim() || managerOptions.some((opt) => opt.name.toLowerCase() === currentManager.trim().toLowerCase()),
    [currentManager, managerOptions],
  );

  const submitForm = handleSubmit((values) => {
    if (!branch) return;
    onSave(branch.id, {
      ...values,
      code: values.code.trim().toUpperCase(),
    });
  });

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) handleRequestClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog">
        <DialogHeader className="border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-border-focus bg-primary-subtle p-2 text-primary-text">
              <Building2 size={22} aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-text-primary">
                {t('MODAL_EDIT_TITLE')}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-text-secondary">
                {t('MODAL_EDIT_DESC')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={submitForm} noValidate className={confirmDiscardOpen ? 'hidden' : 'space-y-4 pt-4'}>
          {serverErrorMessage && (
            <p role="alert" data-testid="admin-branch-edit-server-error" className="rounded-xl border border-danger bg-danger-bg px-3.5 py-2.5 text-xs font-semibold text-danger-text">
              {serverErrorMessage}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="admin-branch-edit-name" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('BRANCH_NAME_LABEL')}
              </label>
              <input id="admin-branch-edit-name" maxLength={100} type="text" readOnly title={t('MANAGED_BY_SUPERADMIN_HINT')} {...register('name')} aria-invalid={Boolean(errors.name)} className="w-full cursor-not-allowed rounded-lg border border-border bg-surface-highlight px-3 py-2 text-sm text-text-secondary focus:outline-none" placeholder={tOr('PLACEHOLDER_BRANCH_NAME', 'e.g. Downtown Central')} />
              {errors.name && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-edit-code" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('BRANCH_CODE_LABEL')}
              </label>
              <input id="admin-branch-edit-code" maxLength={30} type="text" readOnly title={t('MANAGED_BY_SUPERADMIN_HINT')} {...register('code')} aria-invalid={Boolean(errors.code)} className="w-full cursor-not-allowed rounded-lg border border-border bg-surface-highlight px-3 py-2 font-mono text-sm uppercase text-text-secondary focus:outline-none" placeholder={tOr('PLACEHOLDER_BRANCH_CODE', 'e.g. DT-CEN')} />
              {errors.code && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.code.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-edit-manager" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('MANAGER_LABEL')}
              </label>
              <select
                id="admin-branch-edit-manager"
                value={currentManager}
                onChange={(e) => setValue('manager', e.target.value, { shouldDirty: true, shouldValidate: true })}
                aria-invalid={Boolean(errors.manager)}
                className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring"
              >
                <option value="">{tOr('MANAGER_UNASSIGNED_OPTION', '— Unassigned —')}</option>
                {!hasCurrentManagerInOptions && (
                  <option value={currentManager}>{`${currentManager} (${tOr('MANAGER_CUSTOM_SUFFIX', 'Current / Unlinked')})`}</option>
                )}
                {managerOptions.map((opt) => (
                  <option key={opt.id} value={opt.name}>{opt.roleLabel ? `${opt.name} (${opt.roleLabel})` : opt.name}</option>
                ))}
              </select>
              {errors.manager && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.manager.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-edit-phone" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('PHONE_LABEL')}
              </label>
              <input id="admin-branch-edit-phone" maxLength={32} type="tel" inputMode="tel" {...register('phone', { onChange: (e) => { e.target.value = e.target.value.replace(/[^0-9+\-.\s()]/g, ''); } })} aria-invalid={Boolean(errors.phone)} className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_PHONE', 'e.g. +91 9876543210')} />
              {errors.phone && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.phone.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-edit-email" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('EMAIL_LABEL')}
              </label>
              <input id="admin-branch-edit-email" maxLength={254} type="email" {...register('email')} aria-invalid={Boolean(errors.email)} className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_EMAIL', 'e.g. central@library.org')} />
              {errors.email && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-edit-timing" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('TIMINGS_LABEL')}
              </label>
              <input id="admin-branch-edit-timing" maxLength={120} type="text" {...register('timing')} aria-invalid={Boolean(errors.timing)} className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_TIMING', 'e.g. 06:00 AM - 11:00 PM')} />
              {errors.timing && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.timing.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-edit-capacity" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('CAPACITY_LABEL')}
              </label>
              <input id="admin-branch-edit-capacity" type="number" min="0" max="50000" step="1" {...register('totalCapacity')} aria-invalid={Boolean(errors.totalCapacity)} className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_CAPACITY', 'e.g. 150')} />
              {errors.totalCapacity && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.totalCapacity.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-edit-locker-capacity" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {tOr('LOCKER_CAPACITY_LABEL', 'Locker Capacity')} <span className="font-normal normal-case text-text-secondary">{tOr('LOCKER_CAPACITY_HINT', '(0 = No Limit)')}</span>
              </label>
              <input
                id="admin-branch-edit-locker-capacity"
                data-testid="admin-branch-edit-locker-capacity"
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
              <label htmlFor="admin-branch-edit-address" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('ADDRESS_LABEL')}
              </label>
              <textarea id="admin-branch-edit-address" maxLength={1000} rows={2} {...register('address')} aria-invalid={Boolean(errors.address)} className="w-full resize-none rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tOr('PLACEHOLDER_ADDRESS', 'e.g. 123 Main Street, Central Plaza, City')} />
              {errors.address && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.address.message}</p>}
            </div>

            <div className="sm:col-span-2">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('STATUS_LABEL')}
              </span>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input type="radio" name="branchStatus" value="Active" checked={currentStatus === 'Active'} onChange={() => setValue('status', 'Active', { shouldDirty: true })} className="accent-primary" />
                  <span className="text-sm font-medium text-success-text">{t('STATUS_ACTIVE_OPTION')}</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input type="radio" name="branchStatus" value="Inactive" checked={currentStatus === 'Inactive'} onChange={() => setValue('status', 'Inactive', { shouldDirty: true })} className="accent-danger" />
                  <span className="text-sm font-medium text-danger-text">{t('STATUS_INACTIVE_OPTION')}</span>
                </label>
              </div>
            </div>
          </div>

          <DialogFooter className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <button type="button" onClick={handleRequestClose} className="min-h-11 cursor-pointer rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">
              {t('CANCEL')}
            </button>
            <button type="submit" disabled={isSaving} data-testid="admin-save-branch-details-button" className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:opacity-50">
              <Save size={15} aria-hidden="true" />
              <span>{t('SAVE_BRANCH')}</span>
            </button>
          </DialogFooter>
        </form>

        {confirmDiscardOpen && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-overlay-backdrop p-4" role="presentation">
            <div role="alertdialog" aria-modal="true" aria-labelledby="admin-branch-discard-title" aria-describedby="admin-branch-discard-desc" className="w-full max-w-md space-y-4 rounded-xl border border-warning bg-overlay p-5 shadow-dialog">
              <div>
                <h3 id="admin-branch-discard-title" className="text-sm font-bold text-warning-text">{tOr('UNSAVED_CHANGES_TITLE', 'Discard unsaved branch changes?')}</h3>
                <p id="admin-branch-discard-desc" className="mt-1 text-sm text-text-primary">{tOr('UNSAVED_CHANGES_DESCRIPTION', 'You have unsaved changes. Are you sure you want to leave? Your changes will be lost.')}</p>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <button ref={stayEditingBtnRef} type="button" data-testid="admin-branch-keep-editing-btn" onClick={() => setConfirmDiscardOpen(false)} className="min-h-11 cursor-pointer rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">{tOr('UNSAVED_CHANGES_STAY', 'Keep Editing')}</button>
                <button type="button" data-testid="admin-branch-discard-changes-btn" onClick={handleConfirmDiscard} className="min-h-11 cursor-pointer rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">{tOr('UNSAVED_CHANGES_LEAVE', 'Discard Changes')}</button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
