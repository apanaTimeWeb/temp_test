'use client';
/** Responsibility: Superadmin Users Modal; keep this view focused on its named module UI responsibility and delegate domain/state logic to module-owned hooks. */
/** Data-Flow: owning feature event -> local dialog/confirmation state -> typed callback to the owning component; API writes remain contract-gated. */

import { useSuperadminUsersDirectoryValidationMessage } from '@/app/frontend_superadmin/superadmin_users/users_directory/hooks/useSuperadminUsersDirectoryValidationMessage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, KeyRound, RefreshCw, Shield, ShieldCheck, X } from 'lucide-react';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchUsersDirectoryLibraries } from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.api';
import type { SuperadminUsersModalProps } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';
import { SUPERADMIN_USERS_CREATE_ROLE_OPTIONS, SUPERADMIN_USERS_DEFAULT_FORM_VALUES, SUPERADMIN_USERS_ROLE_OPTIONS } from '@/app/frontend_superadmin/superadmin_users/users_directory/constants/SuperadminUsersDirectoryConstants';
import { SUPERADMIN_USERS_FORM_SCHEMA, type SuperadminUsersFormValues } from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';
import { useTranslations } from 'next-intl';
import { useSuperadminUsersDirectoryUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_users/users_directory/hooks/useSuperadminUsersDirectoryUnsavedChangesGuard';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

/** Accessible, schema-validated editor for the preview-only users experience. */
export default function SuperadminUsersDirectoryModal({ showModal, editUser, onClose, handleSave }: SuperadminUsersModalProps) {
  const t = useTranslations('SUPERADMIN_USERS');
  const translateValidationMessage = useSuperadminUsersDirectoryValidationMessage();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const firstInputRef = useRef<HTMLInputElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [showPassword, setShowPassword] = useState(false);
  const [libraries, setLibraries] = useState<Array<{ id: string; name: string; code?: string; city?: string }>>([]);
  const [librariesLoading, setLibrariesLoading] = useState(false);
  const [librarySearch, setLibrarySearch] = useState('');
  const [librarySearchDebounced, setLibrarySearchDebounced] = useState('');

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setLibrarySearchDebounced(librarySearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [librarySearch]);

  // Fetch libraries with debounced search
  useEffect(() => {
    if (!showModal || editUser) return;
    let active = true;
    setLibrariesLoading(true);
    void fetchUsersDirectoryLibraries(librarySearchDebounced)
      .then((res) => {
        if (!active) return;
        const items = (extractSuperadminArray(res) ?? []) as Array<{ id?: string; name?: string; code?: string; city?: string }>;
        setLibraries(
          items
            .filter((item): item is { id: string; name: string; code?: string; city?: string } => Boolean(item?.id && item?.name))
            .map((item) => ({ id: item.id, name: item.name, code: item.code, city: item.city })),
        );
      })
      .catch(() => {
        if (active) setLibraries([]);
      })
      .finally(() => {
        if (active) setLibrariesLoading(false);
      });
    return () => { active = false; };
  }, [editUser, showModal, librarySearchDebounced]);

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
      setLibrarySearch('');
      setLibrarySearchDebounced('');
      return;
    }

    // All dismissal surfaces share this single-flight path while the accessible
    // confirmation dialog is open, so concurrent events cannot close the draft.
    closeRequestPendingRef.current = true;
    try {
      if (await confirmLeaveRef.current()) {
        onCloseRef.current();
        setLibrarySearch('');
        setLibrarySearchDebounced('');
      }
    } catch {
      // Fail closed: an unavailable confirmation must never discard a dirty draft.
    } finally {
      closeRequestPendingRef.current = false;
    }
  };

  // Transform libraries to ComboboxOption for SearchableCombobox
  const libraryOptions = useMemo<ComboboxOption[]>(() =>
    libraries.map((lib) => ({
      value: lib.id,
      label: lib.name,
      subLabel: lib.code ? `${lib.code} · ${lib.city}` : lib.city,
    })), [libraries]);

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
            className="rounded-lg p-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-200 transition-colors cursor-pointer"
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="superadmin-user-role" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">{t("COPY.ROLE_TYPE")}</label>
                <select
                  id="superadmin-user-role"
                  className="w-full rounded-xl border border-indigo-500/25 bg-white/60 dark:bg-slate-900/60 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  aria-invalid={Boolean(errors.role)}
                  aria-describedby={errors.role ? 'superadmin-user-role-error' : undefined}
                  {...register('role')}
                  data-testid="superadmin-users-users-superadmin-user-role-5"
                >
                  {(editUser ? SUPERADMIN_USERS_ROLE_OPTIONS : SUPERADMIN_USERS_CREATE_ROLE_OPTIONS).map((option) => <option key={option.value} value={option.value} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">{t(option.labelKey)}</option>)}
                </select>
                {errors.role?.message && <p id="superadmin-user-role-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400" role="alert">{translateValidationMessage(errors.role.message)}</p>}
              </div>
              <div>
                <label htmlFor="superadmin-user-branch" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  {editUser ? t("COPY.ASSIGNED_TENANT_BRANCH") : 'Assign Library *'}
                </label>
                {editUser ? (
                  <input maxLength={30}
                    id="superadmin-user-branch"
                    className="w-full rounded-xl border border-indigo-500/25 bg-white/60 dark:bg-slate-900/60 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    aria-invalid={Boolean(errors.branch)}
                    aria-describedby={errors.branch ? 'superadmin-user-branch-error' : undefined}
                    {...register('branch')}
                    data-testid="superadmin-users-users-superadmin-user-branch-6"
                  />
                ) : (
                  <SearchableCombobox
                    options={libraryOptions}
                    value={selectedLibraryId}
                    onChange={(value) => {
                      const lib = libraries.find((item) => item.id === value);
                      setValue('libraryId', lib?.id ?? '', { shouldValidate: true, shouldDirty: true });
                      setValue('branch', lib?.name ?? '', { shouldValidate: true, shouldDirty: true });
                    }}
                    placeholder={librariesLoading ? 'Loading libraries...' : 'Select a library...'}
                    searchPlaceholder="Search by name, city, code..."
                    disabled={librariesLoading}
                    aria-invalid={Boolean(errors.branch)}
                    aria-describedby={errors.branch ? 'superadmin-user-branch-error' : undefined}
                    data-testid="superadmin-users-users-superadmin-user-branch-6"
                    search={librarySearch}
                    onSearchChange={setLibrarySearch}
                  />
                )}
                {errors.branch?.message && <p id="superadmin-user-branch-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400" role="alert">{translateValidationMessage(errors.branch.message)}</p>}
              </div>
            </div>
            {!editUser && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="superadmin-user-temp-password" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <KeyRound size={13} className="text-indigo-500" aria-hidden="true" />
                    <span>Temporary Password *</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
                      const generated = `Lib@${suffix}9`;
                      setValue('password', generated, { shouldValidate: true, shouldDirty: true });
                      setShowPassword(true);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer"
                  >
                    <RefreshCw size={11} aria-hidden="true" />
                    <span>Generate</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="superadmin-user-temp-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Min 8 chars, 1 uppercase, 1 number"
                    className="w-full rounded-xl border border-indigo-500/25 bg-white/60 dark:bg-slate-900/60 px-3.5 py-2 pr-10 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                    aria-invalid={Boolean(errors.password)}
                    {...register('password')}
                    data-testid="superadmin-users-users-superadmin-user-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Admin will use this temporary password to sign in and will be prompted to reset it in their Admin Portal.
                </p>
                {errors.password?.message && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400" role="alert">
                    {errors.password.message}
                  </p>
                )}
              </div>
            )}
            <div className="mt-4 p-4 border border-indigo-500/20 rounded-xl bg-white/50 dark:bg-slate-900/50 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <ShieldCheck size={16} aria-hidden="true" className="text-emerald-600 dark:text-emerald-400" /> {t("COPY.ENFORCE_2FA")}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{t("COPY.REQUIRE_TWO_FACTOR_AUTHENTICATION_ON_NEXT_LOGIN_PREVIEW_ONLY")}</p>
              </div>
              <label className="sa-toggle cursor-pointer" htmlFor="superadmin-user-two-factor">
                <span className="sr-only">{t("COPY.ENFORCE_TWO_FACTOR_AUTHENTICATION")}</span>
                <input id="superadmin-user-two-factor" type="checkbox" {...register('twoFactor')} data-testid="superadmin-users-users-superadmin-user-two-factor-7"/>
                <span className="sa-slider" aria-hidden="true" />
              </label>
            </div>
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
