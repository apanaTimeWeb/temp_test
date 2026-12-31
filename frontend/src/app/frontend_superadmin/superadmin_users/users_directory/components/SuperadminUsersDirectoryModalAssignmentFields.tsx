'use client';

import { useState } from 'react';
import type { FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';
import { Eye, EyeOff, KeyRound, RefreshCw, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  SUPERADMIN_USERS_CREATE_ROLE_OPTIONS,
  SUPERADMIN_USERS_ROLE_OPTIONS,
} from '@/app/frontend_superadmin/superadmin_users/users_directory/constants/SuperadminUsersDirectoryConstants';
import type { SuperadminUsersFormValues } from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';
import type { SuperadminUserData } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';
import type { DirectoryLibraryOption } from '@/app/frontend_superadmin/superadmin_users/users_directory/hooks/useSuperadminUsersDirectoryModalLibraries';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface AssignmentFieldsProps {
  editUser: SuperadminUserData | null;
  register: UseFormRegister<SuperadminUsersFormValues>;
  errors: FieldErrors<SuperadminUsersFormValues>;
  setValue: UseFormSetValue<SuperadminUsersFormValues>;
  selectedLibraryId: string;
  libraries: DirectoryLibraryOption[];
  libraryOptions: ComboboxOption[];
  librariesLoading: boolean;
  librarySearch: string;
  onLibrarySearchChange: (value: string) => void;
  translateValidationMessage: (message?: string) => string;
}

export function SuperadminUsersDirectoryModalAssignmentFields({
  editUser,
  register,
  errors,
  setValue,
  selectedLibraryId,
  libraries,
  libraryOptions,
  librariesLoading,
  librarySearch,
  onLibrarySearchChange,
  translateValidationMessage,
}: AssignmentFieldsProps) {
  const t = useTranslations('SUPERADMIN_USERS');
  const [showPassword, setShowPassword] = useState(false);

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="superadmin-user-role" className="text-xs font-semibold text-text-primary block mb-1">{t('COPY.ROLE_TYPE')}</label>
          <select
            id="superadmin-user-role"
            className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-sm text-text-primary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring"
            aria-invalid={Boolean(errors.role)}
            aria-describedby={errors.role ? 'superadmin-user-role-error' : undefined}
            {...register('role')}
            data-testid="superadmin-users-users-superadmin-user-role-5"
          >
            {(editUser ? SUPERADMIN_USERS_ROLE_OPTIONS : SUPERADMIN_USERS_CREATE_ROLE_OPTIONS).map((option) => (
              <option key={option.value} value={option.value} className="bg-card text-text-primary">{t(option.labelKey)}</option>
            ))}
          </select>
          {errors.role?.message && <p id="superadmin-user-role-error" className="mt-1 text-xs text-danger-text" role="alert">{translateValidationMessage(errors.role.message)}</p>}
        </div>
        <div>
          <label htmlFor="superadmin-user-branch" className="text-xs font-semibold text-text-primary block mb-1">
            {editUser ? t('COPY.ASSIGNED_TENANT_BRANCH') : 'Assign Library *'}
          </label>
          {editUser ? (
            <input
              maxLength={120}
              id="superadmin-user-branch"
              className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring"
              aria-invalid={Boolean(errors.branch)}
              aria-describedby={errors.branch ? 'superadmin-user-branch-error' : undefined}
              {...register('branch')}
              data-testid="superadmin-users-users-superadmin-user-branch-6"
            />
          ) : (
            <SearchableCombobox
              id="superadmin-user-branch"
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
              onSearchChange={onLibrarySearchChange}
            />
          )}
          {errors.branch?.message && <p id="superadmin-user-branch-error" className="mt-1 text-xs text-danger-text" role="alert">{translateValidationMessage(errors.branch.message)}</p>}
        </div>
      </div>

      {!editUser && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="superadmin-user-temp-password" className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
              <KeyRound size={13} className="text-primary-text" aria-hidden="true" />
              <span>Temporary Password *</span>
            </label>
            <button
              type="button"
              onClick={() => {
                const buf = new Uint32Array(1);
                globalThis.crypto.getRandomValues(buf);
                const suffix = buf[0].toString(36).slice(0, 4).toUpperCase().padStart(4, 'X');
                const generated = `Lib@${suffix}9`;
                setValue('password', generated, { shouldValidate: true, shouldDirty: true });
                setShowPassword(true);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-text hover:text-primary-hover cursor-pointer"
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
              placeholder="Min 12 chars, 1 uppercase, 1 number"
              className="w-full rounded-xl border border-border bg-input px-3.5 py-2 pr-10 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring font-mono"
              aria-invalid={Boolean(errors.password)}
              {...register('password')}
              data-testid="superadmin-users-users-superadmin-user-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-text-secondary hover:text-text-primary cursor-pointer"
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <p className="mt-1 text-xs text-text-secondary">
            Admin will use this temporary password to sign in and will be prompted to reset it in their Admin Portal.
          </p>
          {errors.password?.message && (
            <p className="mt-1 text-xs text-danger-text" role="alert">
              {errors.password.message}
            </p>
          )}
        </div>
      )}

      <div className="mt-4 p-4 border border-border rounded-xl bg-surface flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text-primary flex items-center gap-1.5">
            <ShieldCheck size={16} aria-hidden="true" className="text-success-text" /> {t('COPY.ENFORCE_2FA')}
          </h3>
          <p className="text-xs text-text-secondary mt-0.5">{t('COPY.REQUIRE_TWO_FACTOR_AUTHENTICATION_ON_NEXT_LOGIN_PREVIEW_ONLY')}</p>
        </div>
        <label className="sa-toggle cursor-pointer" htmlFor="superadmin-user-two-factor">
          <span className="sr-only">{t('COPY.ENFORCE_TWO_FACTOR_AUTHENTICATION')}</span>
          <input id="superadmin-user-two-factor" type="checkbox" {...register('twoFactor')} data-testid="superadmin-users-users-superadmin-user-two-factor-7" />
          <span className="sa-slider" aria-hidden="true" />
        </label>
      </div>
    </>
  );
}
