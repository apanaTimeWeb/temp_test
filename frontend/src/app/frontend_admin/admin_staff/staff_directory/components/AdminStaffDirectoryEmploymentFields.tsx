'use client';
// RESPONSIBILITY: Optional employment, compensation & masked bank-details inputs aligned with BE staff directory DTO.

import type { AdminStaffDirectoryCreateManagerFormValues } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import { useTranslations } from 'next-intl';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';

interface AdminStaffDirectoryEmploymentFieldsProps {
  register: UseFormRegister<AdminStaffDirectoryCreateManagerFormValues>;
  errors: FieldErrors<AdminStaffDirectoryCreateManagerFormValues>;
}

export function AdminStaffDirectoryEmploymentFields({ register, errors }: AdminStaffDirectoryEmploymentFieldsProps) {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  return (
    <fieldset className="space-y-4 rounded-xl border border-border bg-surface-highlight p-4">
      <legend className="px-2 text-xs font-semibold uppercase tracking-wider text-text-secondary">
        {t('EMPLOYMENT_SECTION_TITLE')}
      </legend>
      <div className="admin-shared-card-grid">
        <div>
          <label htmlFor="admin-staff-users-code" className="admin-label">{t('STAFF_CODE')}</label>
          <input id="admin-staff-users-code" type="text" maxLength={32} className="admin-input font-mono" placeholder={t('STAFF_CODE_PLACEHOLDER')} {...register('staffCode')} />
        </div>
        <div>
          <label htmlFor="admin-staff-users-role-label" className="admin-label">{t('ROLE_LABEL')}</label>
          <input id="admin-staff-users-role-label" type="text" maxLength={40} className="admin-input" placeholder={t('ROLE_LABEL_PLACEHOLDER')} {...register('roleLabel')} />
        </div>
      </div>
      <div className="admin-shared-card-grid">
        <div>
          <label htmlFor="admin-staff-users-salary" className="admin-label">{t('BASE_SALARY_MINOR')}</label>
          <input
            id="admin-staff-users-salary"
            type="text"
            inputMode="numeric"
            maxLength={18}
            className="admin-input font-mono"
            placeholder={t('BASE_SALARY_PLACEHOLDER')}
            {...register('baseSalaryMinor', { onChange: (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 18); } })}
            aria-invalid={Boolean(errors.baseSalaryMinor)}
            aria-describedby={errors.baseSalaryMinor ? 'admin-staff-users-salary-error' : undefined}
          />
          {errors.baseSalaryMinor && <p id="admin-staff-users-salary-error" className="admin-error" role="alert">{errors.baseSalaryMinor.message}</p>}
        </div>
        <div>
          <label htmlFor="admin-staff-users-currency" className="admin-label">{t('CURRENCY')}</label>
          <input
            id="admin-staff-users-currency"
            type="text"
            maxLength={3}
            className="admin-input font-mono uppercase"
            placeholder="INR"
            {...register('currency', { onChange: (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); } })}
            aria-invalid={Boolean(errors.currency)}
            aria-describedby={errors.currency ? 'admin-staff-users-currency-error' : undefined}
          />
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
          <label htmlFor="admin-staff-users-bank-ifsc" className="admin-label">{t('BANK_IFSC')}</label>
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
    </fieldset>
  );
}
export default AdminStaffDirectoryEmploymentFields;
