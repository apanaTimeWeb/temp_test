'use client';

import AdminStaffDirectoryEmploymentFields from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryEmploymentFields';
import { ADMIN_STAFF_DIRECTORY_INITIAL_STATUS_OPTIONS } from '@/app/frontend_admin/admin_staff/staff_directory/constants/admin_staff_directory.constants';
import useAdminStaffDirectoryUnsavedChangesGuard from '@/app/frontend_admin/admin_staff/staff_directory/hooks/useAdminStaffDirectoryUnsavedChangesGuard';
import { createAdminStaffDirectoryCreateManagerSchema, type AdminStaffDirectoryCreateManagerFormValues } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import type { AdminStaffDirectoryCreateManagerFormProps } from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import { buildAdminStaffWhatsappUrl } from '@/app/frontend_admin/admin_staff/staff_directory/utils/AdminStaffDirectoryDisplayUtils';
import { type ManagerAppointmentCreds, printManagerAppointmentLetter } from '@/app/frontend_admin/admin_staff/staff_directory/utils/adminStaffDirectoryExports';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { zodResolver } from '@hookform/resolvers/zod';
import { Camera, Check, Copy, Eye, EyeOff, MessageSquare, Printer, ShieldCheck, UserPlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from '@/lib/toast';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

/** Validates and provisions a branch manager account via live staff directory mutation. */
export default function AdminStaffDirectoryCreateManagerForm({ onCreate, onUploadPhoto, canCreate, onDirtyChange, onCreatedFlowComplete }: AdminStaffDirectoryCreateManagerFormProps) {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const router = useRouter();
  const { branches } = useAdminBranch();
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [createdManagerCreds, setCreatedManagerCreds] = useState<ManagerAppointmentCreds | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [showManualPassword, setShowManualPassword] = useState(false);
  const [salaryRupees, setSalaryRupees] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const createdBranchIdRef = useRef<string | undefined>(undefined);

  useEffect(() => () => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
  }, []);
  useEffect(() => () => {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
  }, [photoPreviewUrl]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setPhotoError(t.has('PHOTO_ERR_TYPE') ? t('PHOTO_ERR_TYPE') : 'Please choose a PNG, JPG, or WEBP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoError(t.has('PHOTO_ERR_SIZE') ? t('PHOTO_ERR_SIZE') : 'Image must be 2 MB or smaller.');
      return;
    }
    setPhotoError(null);
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const schema = useMemo(
    () => createAdminStaffDirectoryCreateManagerSchema({
      nameRequired: t('VALIDATION_NAME_REQUIRED'),
      nameTooLong: t('VALIDATION_NAME_TOO_LONG'),
      usernameTooShort: t('VALIDATION_USERNAME_TOO_SHORT'),
      usernameTooLong: t('VALIDATION_USERNAME_TOO_LONG'),
      emailInvalid: t('VALIDATION_EMAIL'),
      phoneInvalid: t('VALIDATION_PHONE'),
      phoneTooLong: t('VALIDATION_PHONE_TOO_LONG'),
      branchRequired: t('VALIDATION_BRANCH'),
      passwordInvalid: t('VALIDATION_PASSWORD'),
      salaryMinorInvalid: t('VALIDATION_SALARY_MINOR'),
      currencyInvalid: t('VALIDATION_CURRENCY'),
      accountMaskedInvalid: t('VALIDATION_ACCOUNT_MASKED'),
      ifscInvalid: t('VALIDATION_IFSC'),
    }),
    [t]
  );

  const form = useForm<AdminStaffDirectoryCreateManagerFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', username: '', email: '', phone: '', passwordSetup: 'auto', manualPassword: '', branchId: '' as unknown as 'b1', initialStatus: 'Active', staffCode: '', roleLabel: 'Branch Manager', baseSalaryMinor: '', currency: 'INR', bankName: '', accountNoMasked: '', ifsc: '', upiId: '' },
    mode: 'onBlur',
  });
  const passwordSetup = form.watch('passwordSetup');

  const errors = form.formState.errors;
  const isDirty = form.formState.isDirty;
  useEffect(() => { onDirtyChange?.(isDirty); }, [isDirty, onDirtyChange]);
  useEffect(() => () => { onDirtyChange?.(false); }, [onDirtyChange]);
  const handleBlockedNavigation = useCallback((href: string) => { setPendingHref(href); setShowDiscardDialog(true); }, []);
  useAdminStaffDirectoryUnsavedChangesGuard(isDirty, handleBlockedNavigation, form.formState.isSubmitting);
  const discardDraft = () => { const destination = pendingHref; form.reset(); setPendingHref(null); setShowDiscardDialog(false); if (destination) router.push(destination); };

  return (
    <div className="admin-card p-8">
      <h2 className="admin-shared-section-title">{t('FORM_TITLE')}</h2>
      {!canCreate && (
        <p className="px-5 pb-3 text-sm text-warning-text" role="status">{t('CREATE_BLOCKED_TOAST')}</p>
      )}
      <form
        data-testid="admin_staff_directory-AdminStaffDirectoryCreateManagerForm-form-001"
        onSubmit={form.handleSubmit(async (values) => {
          // AD-U28-B03: the browser never generates a password; the server returns the one-time credential once.
          const trimmedRupees = salaryRupees.trim();
          const baseSalaryMinor = trimmedRupees && Number.isFinite(Number(trimmedRupees)) && Number(trimmedRupees) >= 0
            ? String(Math.round(Number(trimmedRupees) * 100))
            : '';
          const outcome = await onCreate({ ...values, baseSalaryMinor });
          const result = typeof outcome === 'string' ? outcome : outcome.status;
          const tempPassword = typeof outcome === 'string' ? '' : (outcome.temporaryPassword ?? '');
          const createdStaffId = typeof outcome === 'string' ? undefined : outcome.createdStaffId;
          if (result === 'created') {
            let photoUploadFailed = false;
            if (photoFile && createdStaffId && onUploadPhoto) {
              const photoOk = await onUploadPhoto(createdStaffId, photoFile);
              photoUploadFailed = !photoOk;
            }
            const rawBranch = values.branchId;
            createdBranchIdRef.current = rawBranch || undefined;
            const branchName = branches.find((b) => b.id === rawBranch)?.name || '—';
            setCreatedManagerCreds({
              fullName: values.fullName.trim(), username: values.username.trim(),
              tempPassword, branchName, phone: values.phone.trim(), email: values.email.trim(),
            });
            if (photoUploadFailed) {
              toast.error(t.has('PHOTO_UPLOAD_AFTER_CREATE_FAILED') ? t('PHOTO_UPLOAD_AFTER_CREATE_FAILED') : 'Manager created, but profile photo upload failed. You can upload it from Edit Profile.', { id: 'admin_staff-staff_directory-photo-create-warning' });
            } else {
              toast.success(t('CREATE_SUCCESS', { name: values.fullName.trim() }), { id: 'admin_staff-staff_directory-components-AdminStaffDirectoryCreateManagerForm-toast-44-1' });
            }
            form.reset();
            setSalaryRupees('');
            if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
            setPhotoFile(null);
            setPhotoPreviewUrl(null);
            setPhotoError(photoUploadFailed ? (t.has('PHOTO_UPLOAD_AFTER_CREATE_FAILED') ? t('PHOTO_UPLOAD_AFTER_CREATE_FAILED') : 'Profile photo upload failed. Retry from Edit Profile.') : null);
          } else if (result === 'duplicate') {
            toast.error(t('CREATE_DUPLICATE_ERROR'), { id: 'admin_staff-staff_directory-components-AdminStaffDirectoryCreateManagerForm-toast-44-2' });
          } else if (!canCreate) {
            toast.info(t('CREATE_BLOCKED_TOAST'), { id: 'admin_staff-staff_directory-components-AdminStaffDirectoryCreateManagerForm-toast-44-3' });
          } else if (result === 'blocked') {
            toast.error(branches.length === 0 ? t('VALIDATION_BRANCH') : t('CREATE_BLOCKED_TOAST'), { id: 'admin_staff-staff_directory-components-AdminStaffDirectoryCreateManagerForm-toast-44-4' });
          }
        })}
        noValidate
        className="admin-shared-stack"
      >
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-dashed border-border bg-floating">
            {photoPreviewUrl ? (
              <Image src={photoPreviewUrl} alt="Selected profile preview" fill sizes="80px" unoptimized className="object-cover" />
            ) : (
              <Camera size={18} strokeWidth={2} aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1.5 min-w-0">
            <div className="text-sm font-semibold text-primary-text">{t('PHOTO_TITLE')}</div>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="admin-staff-users-photo" className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-within:ring-2 focus-within:ring-focus-ring">
                <Camera size={14} aria-hidden="true" />
                <span>{photoFile ? t('CHANGE_PHOTO') : t('UPLOAD_PHOTO')}</span>
                <input id="admin-staff-users-photo" data-testid="admin_staff_directory-photo-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhotoSelect} className="sr-only" />
              </label>
              {photoFile && (
                <button type="button" onClick={() => { if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl); setPhotoFile(null); setPhotoPreviewUrl(null); setPhotoError(null); }} className="min-h-11 rounded-xl border border-border bg-surface-highlight px-3 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">Remove</button>
              )}
            </div>
            <div className="text-xs text-text-secondary">PNG, JPG, or WEBP (max 2 MB)</div>
            {photoError && <p role="alert" className="text-xs font-medium text-danger-text">{photoError}</p>}
          </div>
        </div>

        <div className="admin-shared-card-grid">
          <div>
            <label htmlFor="admin-staff-users-full-name" className="admin-label">{t('FULL_NAME')}</label>
            <input maxLength={120} id="admin-staff-users-full-name" type="text" autoComplete="name" className="admin-input" required placeholder={t('FULL_NAME_PLACEHOLDER')} {...form.register('fullName')} aria-invalid={Boolean(errors.fullName)} aria-describedby={errors.fullName ? 'admin-staff-users-full-name-error' : undefined} />
            {errors.fullName && <p id="admin-staff-users-full-name-error" className="admin-error" role="alert">{errors.fullName.message}</p>}
          </div>
          <div>
            <label htmlFor="admin-staff-users-username" className="admin-label">{t('USERNAME')}</label>
            <input maxLength={60} id="admin-staff-users-username" type="text" autoComplete="username" className="admin-input" required placeholder={t('USERNAME_PLACEHOLDER')} {...form.register('username')} aria-invalid={Boolean(errors.username)} aria-describedby={errors.username ? 'admin-staff-users-username-error' : undefined} />
            {errors.username && <p id="admin-staff-users-username-error" className="admin-error" role="alert">{errors.username.message}</p>}
          </div>
        </div>

        <div className="admin-shared-card-grid">
          <div>
            <label htmlFor="admin-staff-users-email" className="admin-label">{t('EMAIL')}</label>
            <input maxLength={254} id="admin-staff-users-email" type="email" autoComplete="email" className="admin-input" required placeholder={t('EMAIL_PLACEHOLDER')} {...form.register('email')} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'admin-staff-users-email-error' : undefined} />
            {errors.email && <p id="admin-staff-users-email-error" className="admin-error" role="alert">{errors.email.message}</p>}
          </div>
          <div>
            <label htmlFor="admin-staff-users-phone" className="admin-label">{t('PHONE')}</label>
            <input
              id="admin-staff-users-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={15}
              className="admin-input font-mono" required placeholder={t('PHONE_PLACEHOLDER')}
              {...form.register('phone', { onChange: (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 15); } })}
              aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'admin-staff-users-phone-error' : undefined}
            />
            {errors.phone && <p id="admin-staff-users-phone-error" className="admin-error" role="alert">{errors.phone.message}</p>}
          </div>
        </div>

        <div className="admin-shared-card-grid">
          <div>
            <label htmlFor="admin-staff-users-password-setup" className="admin-label">{t('PASSWORD_SETUP')}</label>
            <select id="admin-staff-users-password-setup" className="admin-input" required {...form.register('passwordSetup')}>
              <option value="auto">{t('PASSWORD_SETUP_PREVIEW')}</option>
              <option value="manual">{t('PASSWORD_SETUP_MANUAL')}</option>
            </select>
          </div>
          {passwordSetup === 'manual' && (
            <div>
              <label htmlFor="admin-staff-users-manual-password" className="admin-label">{t('MANUAL_PASSWORD')}</label>
              <div className="relative">
                <input
                  id="admin-staff-users-manual-password"
                  type={showManualPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  maxLength={128}
                  className="admin-input pe-12"
                  placeholder={t('MANUAL_PASSWORD_PLACEHOLDER')}
                  {...form.register('manualPassword')}
                  aria-invalid={Boolean(errors.manualPassword)}
                  aria-describedby={errors.manualPassword ? 'admin-staff-users-manual-password-error' : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowManualPassword((prev) => !prev)}
                  aria-label={showManualPassword ? 'Hide password' : 'Show password'}
                  aria-controls="admin-staff-users-manual-password"
                  data-testid="admin_staff_directory-manual-password-toggle"
                  className="absolute end-1 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
                >
                  {showManualPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </div>
              {errors.manualPassword && (
                <p id="admin-staff-users-manual-password-error" className="admin-error" role="alert">
                  {errors.manualPassword.message}
                </p>
              )}
            </div>
          )}
          <div>
            <label htmlFor="admin-staff-users-branch" className="admin-label">{t('BRANCH_ASSIGNMENT')}</label>
            <SearchableCombobox
              id="admin-staff-users-branch"
              aria-label={t('BRANCH_ASSIGNMENT')}
              options={branches.map((branch): ComboboxOption => ({ value: branch.id, label: branch.name }))}
              value={form.watch('branchId')}
              onChange={(val) => form.setValue('branchId', val as AdminStaffDirectoryCreateManagerFormValues['branchId'], { shouldDirty: true, shouldValidate: true })}
              placeholder={t('SELECT_BRANCH')}
              searchPlaceholder={t('BRANCH_SEARCH_PLACEHOLDER')}
              clearable={false}
              countLabel={t('BRANCH_COUNT_LABEL')}
              aria-invalid={Boolean(errors.branchId)}
              aria-describedby={errors.branchId ? 'admin-staff-users-branch-error' : undefined}
            />
            {errors.branchId && <p id="admin-staff-users-branch-error" className="admin-error" role="alert">{errors.branchId.message}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="admin-staff-users-status" className="admin-label">{t('INITIAL_STATUS')}</label>
          <select id="admin-staff-users-status" className="admin-input" required {...form.register('initialStatus')}>
            {ADMIN_STAFF_DIRECTORY_INITIAL_STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status === 'Active' ? t('STATUS_ACTIVE') : t('STATUS_SUSPENDED')}</option>)}
          </select>
        </div>

        <AdminStaffDirectoryEmploymentFields register={form.register} errors={errors} salaryRupees={salaryRupees} onSalaryRupeesChange={setSalaryRupees} />

        <div className="mt-4 flex justify-end">
          <button type="submit" className="admin-btn-primary" disabled={form.formState.isSubmitting}><UserPlus size={18} strokeWidth={2} aria-hidden="true" /> {t('FORM_SUBMIT_ADD')}</button>
        </div>
      </form>

      <Dialog open={showDiscardDialog} onOpenChange={(open) => { if (!open) { setShowDiscardDialog(false); setPendingHref(null); } }}>
        <DialogContent className="space-y-4">
          <DialogTitle>{t('UNSAVED_CHANGES_TITLE')}</DialogTitle>
          <DialogDescription>{t('UNSAVED_CHANGES_DESCRIPTION')}</DialogDescription>
          <DialogFooter>
            <button type="button" className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={() => { setShowDiscardDialog(false); setPendingHref(null); }}>{t('UNSAVED_CHANGES_STAY')}</button>
            <button type="button" className="min-h-11 rounded-md bg-danger px-4 py-2 text-sm font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={discardDraft}>{t('UNSAVED_CHANGES_LEAVE')}</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(createdManagerCreds)} onOpenChange={(open) => { if (!open) { setCreatedManagerCreds(null); onCreatedFlowComplete?.(); } }}>
        <DialogContent className="space-y-4 max-w-lg">
          <div className="flex items-center gap-2 text-primary-text font-bold text-base">
            <ShieldCheck size={20} className="text-success-text" />
            <DialogTitle>{t('CREDS_MODAL_TITLE')}</DialogTitle>
          </div>
          <DialogDescription>
            {t('CREDS_MODAL_DESC')}
          </DialogDescription>

          {createdManagerCreds && (
            <div className="space-y-3 rounded-xl border border-border bg-surface-highlight p-4 text-xs">
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-text-secondary">{t('CREDS_APPOINTED_MANAGER')}</span>
                <span className="font-semibold text-text-primary">{createdManagerCreds.fullName}</span>
              </div>
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-text-secondary">{t('CREDS_ASSIGNED_BRANCH')}</span>
                <span className="font-semibold text-success-text">{createdManagerCreds.branchName}</span>
              </div>
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-text-secondary">{t('CREDS_LOGIN_USERNAME')}</span>
                <span className="font-mono font-bold text-text-primary">@{createdManagerCreds.username}</span>
              </div>
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="text-text-secondary">{t('CREDS_TEMP_PASSWORD')}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-info-text bg-info-bg px-2 py-0.5 rounded border border-info">{createdManagerCreds.tempPassword}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!navigator?.clipboard) { toast.error('Clipboard access is unavailable in this browser.', { id: 'admin-staff-directory-copy-pwd-err' }); return; }
                      try {
                        await navigator.clipboard.writeText(createdManagerCreds.tempPassword);
                        setCopiedKey(true);
                        toast.success(t('CREDS_PASSWORD_COPIED'), { id: 'admin-staff-directory-copy-pwd' });
                        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
                        copyTimerRef.current = window.setTimeout(() => { setCopiedKey(false); copyTimerRef.current = null; }, 2000);
                      } catch { toast.error('Could not copy password. Please copy it manually.', { id: 'admin-staff-directory-copy-pwd-err' }); }
                    }}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded text-text-secondary hover:text-text-primary"
                    aria-label={t('CREDS_COPY_PASSWORD')}
                    title={t('CREDS_COPY_PASSWORD')}
                  >
                    {copiedKey ? <Check size={14} className="text-success-text" /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
              <div className="rounded-lg bg-warning-bg border border-warning p-2.5 text-xs text-warning-text">
                {t('CREDS_SECURITY_WARNING')}
              </div>
            </div>
          )}

          <DialogFooter className="flex flex-col sm:flex-row gap-2">
            <button type="button" onClick={() => {
              if (!createdManagerCreds) return;
              const loginUrl = typeof window !== 'undefined' && window.location.origin ? `${window.location.origin}/login` : '/login';
              const message = `*Manager Appointment*\n\nHello ${createdManagerCreds.fullName},\nYou have been appointed as Operations Manager at *${createdManagerCreds.branchName}*.\n\n*Login URL:* ${loginUrl}\n*Username:* @${createdManagerCreds.username}\n\nYour temporary password is shared separately and is not included in this message.\nPlease change your password upon your first login.\n- Head Office Administration`;
              const waUrl = buildAdminStaffWhatsappUrl(createdManagerCreds.phone, message);
              if (!waUrl) { toast.error(t('VALIDATION_PHONE'), { id: 'admin-staff-directory-wa-err' }); return; }
              const popup = window.open(waUrl, '_blank', 'noopener,noreferrer');
              if (popup) popup.opener = null;
              recordAdminManualWhatsappDispatch({ recipientPhone: createdManagerCreds.phone, messageContent: message, messageType: 'staff_notice', branchId: createdBranchIdRef.current });
            }} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-success hover:opacity-90 text-on-success font-semibold text-xs motion-safe:transition-colors"><MessageSquare size={14} /> {t('CREDS_SEND_WHATSAPP')}</button>
            <button type="button" onClick={() => { if (createdManagerCreds) printManagerAppointmentLetter(createdManagerCreds); }} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-card hover:bg-surface-hover text-text-primary font-semibold text-xs motion-safe:transition-colors"><Printer size={14} /> {t('CREDS_PRINT_LETTER')}</button>
            <button type="button" onClick={() => { setCreatedManagerCreds(null); onCreatedFlowComplete?.(); }} className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-on-primary font-semibold text-xs motion-safe:transition-colors">{t('CREDS_DONE')}</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
