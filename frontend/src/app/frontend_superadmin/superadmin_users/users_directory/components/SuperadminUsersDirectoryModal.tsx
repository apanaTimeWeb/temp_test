'use client';
/** Responsibility: Superadmin Users Modal; keep this view focused on its named module UI responsibility and delegate domain/state logic to module-owned hooks. */
/** Data-Flow: owning feature event -> local dialog/confirmation state -> typed callback to the owning component; API writes remain contract-gated. */

import { useSuperadminUsersDirectoryValidationMessage } from '@/app/frontend_superadmin/superadmin_users/users_directory/hooks/useSuperadminUsersDirectoryValidationMessage';
import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Shield, X } from 'lucide-react';
import type { SuperadminUsersModalProps } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';
import { SUPERADMIN_USERS_DEFAULT_FORM_VALUES } from '@/app/frontend_superadmin/superadmin_users/users_directory/constants/SuperadminUsersDirectoryConstants';
import { SUPERADMIN_USERS_FORM_SCHEMA, type SuperadminUsersFormValues } from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';
import { useTranslations } from 'next-intl';
import { useSuperadminUsersDirectoryUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_users/users_directory/hooks/useSuperadminUsersDirectoryUnsavedChangesGuard';
import { useSuperadminUsersDirectoryModalLibraries } from '@/app/frontend_superadmin/superadmin_users/users_directory/hooks/useSuperadminUsersDirectoryModalLibraries';
import { SuperadminUsersDirectoryModalAssignmentFields } from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryModalAssignmentFields';

/** Accessible, schema-validated editor for the preview-only users experience. */
export default function SuperadminUsersDirectoryModal({ showModal, editUser, onClose, handleSave }: SuperadminUsersModalProps) {
  const t = useTranslations('SUPERADMIN_USERS');
  const translateValidationMessage = useSuperadminUsersDirectoryValidationMessage();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const firstInputRef = useRef<HTMLInputElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const {
    libraries,
    librariesLoading,
    librarySearch,
    setLibrarySearch,
    libraryOptions,
    resetLibrarySearch,
  } = useSuperadminUsersDirectoryModalLibraries(showModal && !editUser);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting , isDirty},
  } = useForm<SuperadminUsersFormValues>({
    resolver: zodResolver(SUPERADMIN_USERS_FORM_SCHEMA),
    defaultValues: { ...SUPERADMIN_USERS_DEFAULT_FORM_VALUES, password: '' },
    mode: 'onBlur',
  });
  const selectedLibraryId = watch('libraryId') ?? '';
  const { confirmLeave } = useSuperadminUsersDirectoryUnsavedChangesGuard(isDirty, t('COPY.UNSAVED_CHANGES_WARNING'));
  const confirmLeaveRef = useRef(confirmLeave);
  confirmLeaveRef.current = confirmLeave;
  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;
  const closeRequestPendingRef = useRef(false);
  const requestCloseRef = useRef<() => Promise<void>>(async () => undefined);
  requestCloseRef.current = async () => {
    if (closeRequestPendingRef.current) return;

    // Keep clean-form dismissal synchronous and avoid opening a confirmation dialog.
    if (!isDirtyRef.current) {
      onCloseRef.current();
      resetLibrarySearch();
      return;
    }

    // All dismissal surfaces share this single-flight path while the accessible
    // confirmation dialog is open, so concurrent events cannot close the draft.
    closeRequestPendingRef.current = true;
    try {
      if (await confirmLeaveRef.current()) {
        onCloseRef.current();
        resetLibrarySearch();
      }
    } catch {
      // Fail closed: an unavailable confirmation must never discard a dirty draft.
    } finally {
      closeRequestPendingRef.current = false;
    }
  };

  // Effect contract: manage keyboard focus, Escape/Tab behavior, and focus restoration for the active dialog or drawer; dependency set [editUser, reset, showModal] is the deliberate re-run boundary.
  useEffect(() => {
    if (!showModal) return;
    reset(editUser ? {
      name: editUser.name,
      username: editUser.username,
      email: editUser.email,
      role: editUser.role,
      libraryId: '',
      branch: editUser.branch,
      twoFactor: editUser.twoFactor,
      password: '',
    } : { ...SUPERADMIN_USERS_DEFAULT_FORM_VALUES, password: '' });
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusFrame = window.requestAnimationFrame(() => firstInputRef.current?.focus());

    const handleDialogKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from<HTMLElement>(dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )).filter((element) => element.getAttribute('aria-hidden') !== 'true');
      if (focusable.length === 0) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener('keydown', handleDialogKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', handleDialogKeyDown);
      previouslyFocused?.focus();
    };
  }, [editUser, reset, showModal]);

  if (!showModal) return null;

  const { ref: nameFormRef, ...nameRegister } = register('name');
  const onSubmit = handleSubmit((values) => {
    if (!editUser) {
      if (!values.libraryId || !values.branch.trim()) {
        setError('branch', { type: 'manual', message: 'Please select a library to assign this Admin' });
        return;
      }
      if (!values.password || values.password.trim().length < 8) {
        setError('password', { type: 'manual', message: 'Temporary password is required (min 8 chars, 1 uppercase, 1 number)' });
        return;
      }
    }
    handleSave(values);
  });

  return (
    <div
      className="sa-wizard-modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestCloseRef.current();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-indigo-500/25 bg-white/95 dark:bg-slate-900/95 p-6 shadow-2xl shadow-black/40 backdrop-blur-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="superadmin-user-modal-title"
        aria-describedby="superadmin-user-modal-description"
        tabIndex={-1}
      >
        <div className="flex items-center justify-between mb-5 pb-4 border-b border-border/80">
          <h2 id="superadmin-user-modal-title" className="text-lg font-bold text-text-primary flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
              <Shield size={18} aria-hidden="true" />
            </div>
            <span>{editUser ? t('COPY.EDIT_USER_CONFIGURATION') : t('COPY.PROVISION_NEW_USER')}</span>
          </h2>
          <button
            type="button"
            aria-label={t("COPY.CLOSE_USER_DIALOG")}
            onClick={() => requestCloseRef.current()}
            className="rounded-lg p-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-200 motion-safe:transition-colors cursor-pointer"
            data-testid="superadmin-users-users-close-user-dialog-1"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p id="superadmin-user-modal-description" className="mb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          {t("COPY.CHANGES_IN_THIS_SCREEN_UPDATE_SAMPLE_DATA_IN_THIS_PAGE_ONLY_NO_USER_ACCOUNT_IS_CREATED_OR_CHANGED_ON_THE_SERVER")}
        </p>

        <form onSubmit={onSubmit} noValidate data-testid="superadmin-superadmin-users-overview-modal-form-line-123">
          <div className="space-y-4 mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="superadmin-user-full-name" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">{t("COPY.FULL_NAME")}</label>
                <input maxLength={30}
                  id="superadmin-user-full-name"
                  autoComplete="name"
                  className="w-full rounded-xl border border-indigo-500/25 bg-white/60 dark:bg-slate-900/60 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'superadmin-user-full-name-error' : undefined}
                  {...nameRegister}
                  ref={(el) => {
                    nameFormRef(el);
                    firstInputRef.current = el;
                  }}
                  data-testid="superadmin-users-users-superadmin-user-full-name-2"
                />
                {errors.name?.message && <p id="superadmin-user-full-name-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400" role="alert">{translateValidationMessage(errors.name.message)}</p>}
              </div>
              <div>
                <label htmlFor="superadmin-user-username" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">{t("COPY.USERNAME")}</label>
                <input maxLength={30}
                  id="superadmin-user-username"
                  autoComplete="username"
                  className="w-full rounded-xl border border-indigo-500/25 bg-white/60 dark:bg-slate-900/60 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  aria-invalid={Boolean(errors.username)}
                  aria-describedby={errors.username ? 'superadmin-user-username-error' : undefined}
                  {...register('username')}
                  data-testid="superadmin-users-users-superadmin-user-username-3"
                />
                {errors.username?.message && <p id="superadmin-user-username-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400" role="alert">{translateValidationMessage(errors.username.message)}</p>}
              </div>
            </div>
            <div>
              <label htmlFor="superadmin-user-email" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">{t("COPY.EMAIL_ADDRESS")}</label>
              <input maxLength={30}
                id="superadmin-user-email"
                type="email"
                autoComplete="email"
                className="w-full rounded-xl border border-indigo-500/25 bg-white/60 dark:bg-slate-900/60 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'superadmin-user-email-error' : undefined}
                {...register('email')}
                data-testid="superadmin-users-users-superadmin-user-email-4"
              />
              {errors.email?.message && <p id="superadmin-user-email-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400" role="alert">{translateValidationMessage(errors.email.message)}</p>}
            </div>
            <SuperadminUsersDirectoryModalAssignmentFields
              editUser={editUser}
              register={register}
              errors={errors}
              setValue={setValue}
              selectedLibraryId={selectedLibraryId}
              libraries={libraries}
              libraryOptions={libraryOptions}
              librariesLoading={librariesLoading}
              librarySearch={librarySearch}
              onLibrarySearchChange={setLibrarySearch}
              translateValidationMessage={translateValidationMessage}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-border/80">
            <button
              type="button"
              className="px-4 py-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 text-xs sm:text-sm font-semibold motion-safe:transition-all cursor-pointer"
              onClick={() => requestCloseRef.current()}
              data-testid="superadmin-users-users-cancel-8"
            >
              {t("COPY.CANCEL")}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold text-xs sm:text-sm shadow-md shadow-indigo-500/25 motion-safe:transition-all active:scale-95 cursor-pointer disabled:opacity-50"
              disabled={isSubmitting}
              data-testid="superadmin-users-users-saving-preview-9"
            >
              {isSubmitting ? t('COPY.SAVING_PREVIEW') : editUser ? t('COPY.UPDATE_CONFIGURATION_PREVIEW') : t('COPY.ADD_USER_PREVIEW')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
