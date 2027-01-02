'use client';
// RESPONSIBILITY: Form input fields for Add Asset modal (name, cost, date, location, optional vendor/serial/notes).

import { MANAGER_ASSETS_REGISTER_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/assets_register/constants/ManagerAssetsRegisterConstants';
import type { ManagerAssetsRegisterAssetFormData } from '@/app/frontend_manager/manager_accounts_assets/assets_register/schemas/ManagerAssetsRegisterAssetFormSchema';
import { useTranslations } from 'next-intl';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';

interface ManagerAssetsRegisterAddModalFieldsProps {
  register: UseFormRegister<ManagerAssetsRegisterAssetFormData>;
  errors: FieldErrors<ManagerAssetsRegisterAssetFormData>;
  translateErr: (msg?: string) => string | undefined;
}

export function ManagerAssetsRegisterAddModalFields({
  register,
  errors,
  translateErr,
}: ManagerAssetsRegisterAddModalFieldsProps) {
  const tUi = useTranslations('manager.manager_assets_register.ui');
  const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

  return (
    <>
      <div>
        <label htmlFor="asset-name" className="text-xs font-semibold text-text-secondary block mb-1">
          {tUi('field_name')} *
        </label>
        <input
          maxLength={MANAGER_ASSETS_REGISTER_LIMITS.NAME_MAX}
          id="asset-name"
          type="text"
          className={`mgr-input w-full min-h-11 text-xs ${errors.name ? 'border-danger' : ''}`}
          placeholder={tUi('field_name_placeholder')}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'asset-name-error' : undefined}
          {...register('name')}
        />
        {errors.name && (
          <p id="asset-name-error" role="alert" className="text-danger-text text-xs mt-1 font-medium">
            {translateErr(errors.name.message)}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="asset-value" className="text-xs font-semibold text-text-secondary block mb-1">
            {tUi('field_purchase_cost')} *
          </label>
          <input
            id="asset-value"
            type="number"
            step="0.01"
            min="0.01"
            className={`mgr-input w-full min-h-11 text-xs font-mono font-bold ${errors.purchaseValue ? 'border-danger' : ''}`}
            placeholder="0.00"
            aria-invalid={Boolean(errors.purchaseValue)}
            aria-describedby={errors.purchaseValue ? 'asset-value-error' : undefined}
            {...register('purchaseValue')}
          />
          {errors.purchaseValue && (
            <p id="asset-value-error" role="alert" className="text-danger-text text-xs mt-1 font-medium">
              {translateErr(errors.purchaseValue.message)}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="asset-date" className="text-xs font-semibold text-text-secondary block mb-1">
            {tUi('field_purchase_date')} *
          </label>
          <input
            id="asset-date"
            type="date"
            max={todayIst}
            className={`mgr-input w-full min-h-11 text-xs ${errors.purchaseDate ? 'border-danger' : ''}`}
            aria-invalid={Boolean(errors.purchaseDate)}
            aria-describedby={errors.purchaseDate ? 'asset-date-error' : undefined}
            {...register('purchaseDate')}
          />
          {errors.purchaseDate && (
            <p id="asset-date-error" role="alert" className="text-danger-text text-xs mt-1 font-medium">
              {translateErr(errors.purchaseDate.message)}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="asset-location" className="text-xs font-semibold text-text-secondary block mb-1">
          {tUi('field_location')} *
        </label>
        <input
          maxLength={MANAGER_ASSETS_REGISTER_LIMITS.LOCATION_MAX}
          id="asset-location"
          type="text"
          className={`mgr-input w-full min-h-11 text-xs ${errors.location ? 'border-danger' : ''}`}
          placeholder={tUi('field_location_placeholder')}
          aria-invalid={Boolean(errors.location)}
          aria-describedby={errors.location ? 'asset-location-error' : undefined}
          {...register('location')}
        />
        {errors.location && (
          <p id="asset-location-error" role="alert" className="text-danger-text text-xs mt-1 font-medium">
            {translateErr(errors.location.message)}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="asset-vendor" className="text-xs font-semibold text-text-secondary block mb-1">
            {tUi('field_vendor')}
          </label>
          <input
            maxLength={MANAGER_ASSETS_REGISTER_LIMITS.VENDOR_NAME_MAX}
            id="asset-vendor"
            type="text"
            className="mgr-input w-full min-h-11 text-xs"
            placeholder={tUi('field_vendor_placeholder')}
            {...register('vendorName')}
          />
        </div>

        <div>
          <label htmlFor="asset-serial" className="text-xs font-semibold text-text-secondary block mb-1">
            {tUi('field_serial')}
          </label>
          <input
            maxLength={MANAGER_ASSETS_REGISTER_LIMITS.SERIAL_NUMBER_MAX}
            id="asset-serial"
            type="text"
            className="mgr-input w-full min-h-11 text-xs font-mono"
            placeholder={tUi('field_serial_placeholder')}
            {...register('serialNumber')}
          />
        </div>
      </div>

      <div>
        <label htmlFor="asset-notes" className="text-xs font-semibold text-text-secondary block mb-1">
          {tUi('field_notes')}
        </label>
        <textarea
          maxLength={MANAGER_ASSETS_REGISTER_LIMITS.NOTES_MAX}
          id="asset-notes"
          rows={2}
          className="mgr-input w-full text-xs"
          placeholder={tUi('field_notes_placeholder')}
          {...register('notes')}
        />
      </div>
    </>
  );
}
