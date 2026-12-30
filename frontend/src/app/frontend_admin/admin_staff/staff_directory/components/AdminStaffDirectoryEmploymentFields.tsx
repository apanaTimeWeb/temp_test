'use client';
// RESPONSIBILITY: Optional employment, compensation (Rupees input converted to minor units on submit), currency dropdown & masked bank-details inputs aligned with BE staff directory DTO.

import type { AdminStaffDirectoryCreateManagerFormValues } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import { useTranslations } from 'next-intl';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';

export const ADMIN_STAFF_ROLE_OPTIONS = [
  'Branch Manager',
  'Manager',
  'Librarian',
  'Receptionist',
  'Accountant',
  'Shift Supervisor',
  'Security Guard',
  'Support Staff',
] as const;

export const ADMIN_STAFF_CURRENCY_OPTIONS = [
  { code: 'INR', label: 'INR (₹ Indian Rupee)' },
  { code: 'USD', label: 'USD ($ US Dollar)' },
  { code: 'EUR', label: 'EUR (€ Euro)' },
  { code: 'GBP', label: 'GBP (£ British Pound)' },
  { code: 'AED', label: 'AED (UAE Dirham)' },
] as const;

interface AdminStaffDirectoryEmploymentFieldsProps {
  register: UseFormRegister<AdminStaffDirectoryCreateManagerFormValues>;
  errors: FieldErrors<AdminStaffDirectoryCreateManagerFormValues>;
  salaryRupees: string;
  onSalaryRupeesChange: (val: string) => void;
}

export function AdminStaffDirectoryEmploymentFields({
  register,
  errors,
  salaryRupees,
  onSalaryRupeesChange,
}: AdminStaffDirectoryEmploymentFieldsProps) {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  return (
    <fieldset className="space-y-4 rounded-xl border border-border bg-surface-highlight p-4">
      <legend className="px-2 text-xs font-semibold uppercase tracking-wider text-text-secondary">
        {t('EMPLOYMENT_SECTION_TITLE')}
      </legend>
      <div className="admin-shared-card-grid">
        <div>
          <label htmlFor="admin-staff-users-role-label" className="admin-label">{t('ROLE_LABEL')}</label>
          <select
            id="admin-staff-users-role-label"
            data-testid="admin_staff_directory-role-select"
            className="admin-input min-h-11"
            {...register('roleLabel')}
          >
            {ADMIN_STAFF_ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="admin-staff-users-code" className="admin-label">{t('STAFF_CODE')} <span className="font-normal normal-case text-text-secondary">(Optional)</span></label>
          <input id="admin-staff-users-code" type="text" maxLength={32} className="admin-input font-mono" placeholder="Auto / e.g. STF-001 (Optional)" {...register('staffCode')} />
        </div>
      </div>
      <div className="admin-shared-card-grid">
        <div>
          <label htmlFor="admin-staff-users-salary" className="admin-label">{t('PROFILE_COMPENSATION')}</label>
          <input
            id="admin-staff-users-salary"
            data-testid="admin_staff_directory-salary-rupees-input"
            type="text"
            inputMode="decimal"
            maxLength={12}
            className="admin-input font-mono"
            placeholder="e.g. 25000"
            value={salaryRupees}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/[^0-9.]/g, '');
              const parts = cleaned.split('.');
              const next = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
              onSalaryRupeesChange(next.slice(0, 12));
            }}
            aria-invalid={Boolean(errors.baseSalaryMinor)}
            aria-describedby="admin-staff-users-salary-hint"
          />
          <p id="admin-staff-users-salary-hint" className="mt-1 text-xs text-text-secondary">
            Enter amount in major currency (e.g. 25000 for ₹25,000); converted to minor units automatically.
          </p>
          {errors.baseSalaryMinor && <p id="admin-staff-users-salary-error" className="admin-error" role="alert">{errors.baseSalaryMinor.message}</p>}
        </div>
        <div>
          <label htmlFor="admin-staff-users-currency" className="admin-label">{t('CURRENCY')}</label>
          <select
            id="admin-staff-users-currency"
            data-testid="admin_staff_directory-currency-select"
            className="admin-input min-h-11 font-mono"
            {...register('currency')}
            aria-invalid={Boolean(errors.currency)}
          >
            {ADMIN_STAFF_CURRENCY_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>{c.label}</option>
            ))}
          </select>
          {errors.currency && <p id="admin-staff-users-currency-error" className="admin-error" role="alert">{errors.currency.message}</p>}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="admin-staff-users-bank-name" className="admin-label">{t('BANK_NAME')}</label>
          <input id="admin-staff-users-bank-name" type="text" maxLength={80} className="admin-input" placeholder={t('BANK_NAME_PLACEHOLDER')} {...register('bankName')} />
        </div>
        <div>
          <label htmlFor="admin-staff-users-bank-acc" className="admin-label">{t('BANK_ACCOUNT_MASKED')}</label>
          <input
            id="admin-staff-users-bank-acc"
            type="text"
            maxLength={32}
            className="admin-input font-mono"
            placeholder={t('BANK_ACCOUNT_PLACEHOLDER')}
            {...register('accountNoMasked')}
            aria-invalid={Boolean(errors.accountNoMasked)}
            aria-describedby={errors.accountNoMasked ? 'admin-staff-users-bank-acc-error' : undefined}
          />
          {errors.accountNoMasked && <p id="admin-staff-users-bank-acc-error" className="admin-error" role="alert">{errors.accountNoMasked.message}</p>}
        </div>
        <div>
          <label htmlFor="admin-staff-users-bank-ifsc" className="admin-label">{t('BANK_IFSC')} <span className="font-normal normal-case text-text-secondary">(Optional)</span></label>
          <input
            id="admin-staff-users-bank-ifsc"
            type="text"
            maxLength={11}
            className="admin-input font-mono uppercase"
            placeholder={t('BANK_IFSC_PLACEHOLDER')}
            {...register('ifsc', { onChange: (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11); } })}
            aria-invalid={Boolean(errors.ifsc)}
            aria-describedby={errors.ifsc ? 'admin-staff-users-bank-ifsc-error' : undefined}
          />
          {errors.ifsc && <p id="admin-staff-users-bank-ifsc-error" className="admin-error" role="alert">{errors.ifsc.message}</p>}
        </div>
      </div>
      <div>
        <label htmlFor="admin-staff-users-upi-id" className="admin-label">
          {t('UPI_ID_LABEL')} <span className="font-normal normal-case text-text-secondary">({t('UPI_OR_BANK_HINT')})</span>
        </label>
        <input
          id="admin-staff-users-upi-id"
          data-testid="admin_staff_directory-upi-id-input"
          type="text"
          maxLength={100}
          className="admin-input font-mono"
          placeholder="e.g. name@okaxis / 9876543210@ybl"
          {...register('upiId')}
          aria-invalid={Boolean(errors.upiId)}
          aria-describedby={errors.upiId ? 'admin-staff-users-upi-id-error' : undefined}
        />
        {errors.upiId && <p id="admin-staff-users-upi-id-error" className="admin-error" role="alert">{errors.upiId.message}</p>}
      </div>
    </fieldset>
  );
}
export default AdminStaffDirectoryEmploymentFields;

