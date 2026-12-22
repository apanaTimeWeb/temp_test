'use client';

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
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const BranchEditSchema = z.object({
  name: z.string().trim().min(1, 'Branch name is required').max(100),
  code: z.string().trim().min(1, 'Branch code is required').max(30),
  manager: z.string().max(100),
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((value) => {
      if (!value) return true;
      const digits = value.replace(/\D/g, '');
      return digits.length >= 8 && digits.length <= 15 && /^[+()\d.\s-]+$/.test(value);
    }, 'Enter a valid phone number (8–15 digits)'),
  email: z
    .string()
    .trim()
    .max(254)
    .refine((value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 'Enter a valid email address'),
  address: z.string().trim().max(1000).optional().default(''),
  timing: z.string().max(100),
  totalCapacity: z.coerce.number().min(1).max(1000),
  status: z.enum(['Active', 'Inactive']),
});

export type AdminBranchEditFormValues = z.infer<typeof BranchEditSchema>;

interface AdminSettingsBranchesEditModalProps {
  branch: AdminSettingsBranchRecord | null;
  open: boolean;
  isSaving?: boolean;
  onClose: () => void;
  onSave: (branchId: string, values: AdminBranchEditFormValues) => void;
}

const cleanDisplayValue = (val?: string | null) => (!val || val === '—' || val === '-' ? '' : val);

export function AdminSettingsBranchesEditModal({
  branch,
  open,
  isSaving = false,
  onClose,
  onSave,
}: AdminSettingsBranchesEditModalProps) {
  const t = useTranslations('ADMIN_BRANCHES');
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<AdminBranchEditFormValues>({
    resolver: zodResolver(BranchEditSchema),
    defaultValues: {
      name: '',
      code: '',
      manager: '',
      phone: '',
      email: '',
      address: '',
      timing: '06:00 AM - 11:00 PM',
      totalCapacity: 100,
      status: 'Active',
    },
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
      timing: cleanDisplayValue(branch.timing) || '06:00 AM - 11:00 PM',
      totalCapacity: branch.totalCapacity || 100,
      status: branch.status === 'Inactive' ? 'Inactive' : 'Active',
    });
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

  const currentStatus = watch('status');

  const submitForm = handleSubmit((values) => {
    if (!branch) return;
    onSave(branch.id, {
      ...values,
      code: values.code.trim().toUpperCase(),
    });
  });

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="max-w-xl rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog">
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

        <form onSubmit={submitForm} noValidate className="space-y-4 pt-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="admin-branch-edit-name" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('BRANCH_NAME_LABEL')}
              </label>
              <input id="admin-branch-edit-name" maxLength={100} type="text" readOnly title={t('MANAGED_BY_SUPERADMIN_HINT')} {...register('name')} aria-invalid={Boolean(errors.name)} className="w-full cursor-not-allowed rounded-lg border border-border bg-surface-highlight px-3 py-2 text-sm text-text-secondary focus:outline-none" placeholder="e.g. Downtown Central" />
              {errors.name && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-edit-code" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('BRANCH_CODE_LABEL')}
              </label>
              <input id="admin-branch-edit-code" maxLength={30} type="text" readOnly title={t('MANAGED_BY_SUPERADMIN_HINT')} {...register('code')} aria-invalid={Boolean(errors.code)} className="w-full cursor-not-allowed rounded-lg border border-border bg-surface-highlight px-3 py-2 font-mono text-sm uppercase text-text-secondary focus:outline-none" placeholder="e.g. DT-CEN" />
              {errors.code && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.code.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-edit-manager" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('MANAGER_LABEL')}
              </label>
              <input id="admin-branch-edit-manager" maxLength={100} type="text" {...register('manager')} className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus" placeholder="e.g. Vikram Singh" />
            </div>

            <div>
              <label htmlFor="admin-branch-edit-phone" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('PHONE_LABEL')}
              </label>
              <input
                id="admin-branch-edit-phone"
                maxLength={20}
                type="tel"
                inputMode="tel"
                {...register('phone', {
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/[^0-9+\-\s()]/g, '');
                  },
                })}
                aria-invalid={Boolean(errors.phone)}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
                placeholder="e.g. +91 9876543210"
              />
              {errors.phone && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.phone.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-edit-email" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('EMAIL_LABEL')}
              </label>
              <input
                id="admin-branch-edit-email"
                maxLength={254}
                type="email"
                {...register('email')}
                aria-invalid={Boolean(errors.email)}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
                placeholder="e.g. central@library.org"
              />
              {errors.email && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="admin-branch-edit-timing" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('TIMINGS_LABEL')}
              </label>
              <input id="admin-branch-edit-timing" maxLength={100} type="text" {...register('timing')} className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus" placeholder="e.g. 06:00 AM - 11:00 PM" />
            </div>

            <div>
              <label htmlFor="admin-branch-edit-capacity" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('CAPACITY_LABEL')}
              </label>
              <input id="admin-branch-edit-capacity" type="number" min="1" max="1000" {...register('totalCapacity')} className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus" placeholder="e.g. 150" />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="admin-branch-edit-address" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('ADDRESS_LABEL')}
              </label>
              <textarea id="admin-branch-edit-address" maxLength={1000} rows={2} {...register('address')} aria-invalid={Boolean(errors.address)} className="w-full resize-none rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus" placeholder="e.g. 123 Main Street, Central Plaza, City" />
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
            <button type="button" onClick={onClose} className="min-h-11 cursor-pointer rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors">
              {t('CANCEL')}
            </button>
            <button type="submit" disabled={isSaving} data-testid="admin-save-branch-details-button" className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors disabled:opacity-50">
              <Save size={15} aria-hidden="true" />
              <span>{t('SAVE_BRANCH')}</span>
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
