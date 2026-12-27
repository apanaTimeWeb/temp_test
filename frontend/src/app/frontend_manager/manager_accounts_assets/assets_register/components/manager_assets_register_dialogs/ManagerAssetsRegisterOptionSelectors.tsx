'use client';
// RESPONSIBILITY: Accessible category and initial status pill selectors for the Add Asset modal.

import type { ManagerAssetsRegisterAssetFormData } from '@/app/frontend_manager/manager_accounts_assets/assets_register/schemas/ManagerAssetsRegisterAssetFormSchema';
import { Archive, Armchair, Camera, CheckCircle2, Cpu, Droplets, Package, Wifi, Wrench, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { UseFormSetValue } from 'react-hook-form';

export type CategoryType =
  | 'AC_HVAC'
  | 'INVERTER_POWER'
  | 'FURNITURE'
  | 'WATER_PURIFIER'
  | 'CCTV_SECURITY'
  | 'NETWORK_HARDWARE'
  | 'ELECTRONICS'
  | 'OTHER';
export type StatusType = 'active' | 'maintenance' | 'disposed';

export const ASSET_CATEGORIES = [
  { id: 'AC_HVAC' as const, labelKey: 'category_ac_hvac' as const, subKey: 'category_ac_hvac_sub' as const, icon: Package, activeClass: 'shadow-card bg-info border-info text-on-info' },
  { id: 'INVERTER_POWER' as const, labelKey: 'category_inverter_power' as const, subKey: 'category_inverter_power_sub' as const, icon: Zap, activeClass: 'shadow-card bg-warning border-warning text-on-warning' },
  { id: 'FURNITURE' as const, labelKey: 'category_furniture' as const, subKey: 'category_furniture_sub' as const, icon: Armchair, activeClass: 'shadow-card bg-warning border-warning text-on-warning' },
  { id: 'WATER_PURIFIER' as const, labelKey: 'category_water_purifier' as const, subKey: 'category_water_purifier_sub' as const, icon: Droplets, activeClass: 'shadow-card bg-info border-info text-on-info' },
  { id: 'CCTV_SECURITY' as const, labelKey: 'category_cctv_security' as const, subKey: 'category_cctv_security_sub' as const, icon: Camera, activeClass: 'shadow-card bg-success border-success text-on-success' },
  { id: 'NETWORK_HARDWARE' as const, labelKey: 'category_network_hardware' as const, subKey: 'category_network_hardware_sub' as const, icon: Wifi, activeClass: 'shadow-card bg-primary border-primary text-on-primary' },
  { id: 'ELECTRONICS' as const, labelKey: 'category_electronics' as const, subKey: 'category_electronics_sub' as const, icon: Cpu, activeClass: 'shadow-card bg-purple-bg border-purple-text text-purple-text' },
  { id: 'OTHER' as const, labelKey: 'category_other' as const, subKey: 'category_other_sub' as const, icon: Package, activeClass: 'shadow-card bg-text-secondary border-text-secondary text-on-primary' },
];

export const ASSET_STATUSES = [
  {
    id: 'active' as const,
    labelKey: 'status_active' as const,
    subKey: 'status_active_sub' as const,
    icon: CheckCircle2,
    activeClass: 'shadow-card bg-success border-success text-on-success',
  },
  {
    id: 'maintenance' as const,
    labelKey: 'status_maintenance' as const,
    subKey: 'status_maintenance_sub' as const,
    icon: Wrench,
    activeClass: 'shadow-card bg-warning border-warning text-on-warning',
  },
  {
    id: 'disposed' as const,
    labelKey: 'status_disposed' as const,
    subKey: 'status_disposed_sub' as const,
    icon: Archive,
    activeClass: 'shadow-card bg-text-secondary border-text-secondary text-on-primary',
  },
];

export function ManagerAssetsRegisterCategorySelector({
  selectedCategory,
  setSelectedCategory,
  setValue,
  errorMessage,
}: {
  selectedCategory: CategoryType;
  setSelectedCategory: (val: CategoryType) => void;
  setValue: UseFormSetValue<ManagerAssetsRegisterAssetFormData>;
  errorMessage?: string;
}) {
  const tUi = useTranslations('manager.manager_assets_register.ui');

  return (
    <fieldset>
      <legend className="text-xs font-semibold text-text-secondary flex items-center gap-1.5 mb-2">
        <Package size={14} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
        {tUi('field_category')} *
      </legend>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {ASSET_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setSelectedCategory(cat.id);
                setValue('category', cat.id, { shouldValidate: true, shouldDirty: true });
              }}
              className={`flex min-h-11 flex-col items-center justify-center p-2 rounded-xl border text-center motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                isSelected
                  ? `${cat.activeClass} font-bold`
                  : 'border-border bg-surface-highlight hover:bg-surface-hover text-text-secondary hover:text-text-primary'
              }`}
            >
              <Icon size={16} strokeWidth={2} className="mb-1 shrink-0" aria-hidden="true" />
              <span className="text-xs font-bold leading-tight">{tUi(cat.labelKey)}</span>
              <span className="text-[11px] mt-0.5 opacity-90">{tUi(cat.subKey)}</span>
            </button>
          );
        })}
      </div>
      {errorMessage && (
        <p id="asset-category-error" role="alert" className="text-danger-text text-xs mt-1 font-medium">
          {errorMessage}
        </p>
      )}
    </fieldset>
  );
}

export function ManagerAssetsRegisterStatusSelector({
  selectedStatus,
  setSelectedStatus,
  setValue,
}: {
  selectedStatus: StatusType;
  setSelectedStatus: (val: StatusType) => void;
  setValue: UseFormSetValue<ManagerAssetsRegisterAssetFormData>;
}) {
  const tUi = useTranslations('manager.manager_assets_register.ui');

  return (
    <fieldset>
      <legend className="text-xs font-semibold text-text-secondary block mb-2">
        {tUi('field_initial_condition')} *
      </legend>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {ASSET_STATUSES.map((st) => {
          const Icon = st.icon;
          const isSelected = selectedStatus === st.id;
          return (
            <button
              key={st.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setSelectedStatus(st.id);
                setValue('status', st.id, { shouldValidate: true, shouldDirty: true });
              }}
              className={`flex min-h-11 flex-col items-center justify-center p-2 rounded-xl border text-center motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                isSelected
                  ? `${st.activeClass} font-bold`
                  : 'border-border bg-surface-highlight hover:bg-surface-hover text-text-secondary hover:text-text-primary'
              }`}
            >
              <Icon size={16} strokeWidth={2} className="mb-1 shrink-0" aria-hidden="true" />
              <span className="text-xs font-bold leading-tight">{tUi(st.labelKey)}</span>
              <span className="text-[11px] mt-0.5 opacity-90">{tUi(st.subKey)}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
