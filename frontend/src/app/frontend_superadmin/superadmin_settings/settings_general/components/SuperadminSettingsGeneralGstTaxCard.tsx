'use client';

import React, { useMemo } from 'react';
import { useFormContext, type UseFormReturn } from 'react-hook-form';
import { Building2, ShieldCheck, Save, RefreshCw } from 'lucide-react';
import { INDIAN_GST_STATES_AND_UTS } from '@/app/frontend_superadmin/superadmin_settings/settings_general/constants/SuperadminSettingsGeneralConstants';
import type { SuperadminSettingsFormValues } from '@/app/frontend_superadmin/superadmin_settings/settings_general/types/SuperadminSettingsGeneralTypes';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

export interface SuperadminGstTaxSettingsState {
  legalName: string;
  tradeName: string;
  billingAddress: string;
  city: string;
  state: string;
  stateCode: string;
  pinCode: string;
  gstin: string;
  sacCode: string;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  invoicePrefix: string;
  taxCalculationMode: 'exclusive' | 'inclusive';
}

const DEFAULT_GST_SETTINGS: SuperadminGstTaxSettingsState = {
  legalName: 'Smart Library Cloud Technologies India Pvt Ltd',
  tradeName: 'Smart Library SaaS',
  billingAddress: 'Tower B, Tech Innovation Hub, Outer Ring Road',
  city: 'New Delhi',
  state: 'Delhi',
  stateCode: '07',
  pinCode: '110001',
  gstin: '07AAACS9988D1Z2',
  sacCode: '998313',
  cgstRate: 9,
  sgstRate: 9,
  igstRate: 18,
  invoicePrefix: 'INV-2026-',
  taxCalculationMode: 'exclusive',
};

interface SuperadminSettingsGeneralGstTaxCardProps {
  onSaveTaxProfile?: () => void;
  isSavingTax?: boolean;
}

export const SuperadminSettingsGeneralGstTaxCard: React.FC<SuperadminSettingsGeneralGstTaxCardProps> = ({
  onSaveTaxProfile,
  isSavingTax = false,
}) => {
  const formCtx = useFormContext<SuperadminSettingsFormValues>() as UseFormReturn<SuperadminSettingsFormValues> | null;
  const watchedTax = formCtx?.watch('gstTaxConfig');
  const config: SuperadminGstTaxSettingsState = useMemo(
    () => ({
      ...DEFAULT_GST_SETTINGS,
      ...(watchedTax ?? {}),
    }),
    [watchedTax],
  );

  const updateField = (patch: Partial<SuperadminGstTaxSettingsState>) => {
    formCtx?.setValue('gstTaxConfig', { ...config, ...patch }, { shouldDirty: true, shouldValidate: true });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveTaxProfile?.();
  };

  return (
    <div className="rounded-2xl border border-border bg-card shadow-sm p-6 space-y-6 hover:border-border-focus motion-safe:transition-all">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-subtle border border-border text-primary-text">
            <Building2 size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-text-primary">GST, Legal Entity & Tax Configuration</h2>
              <span className="rounded-full bg-success-bg border border-success px-2.5 py-0.5 text-xs font-semibold text-success-text flex items-center gap-1">
                <ShieldCheck size={10} /> Active
              </span>
            </div>
            <p className="text-xs text-text-secondary">Platform legal entity, B2B SAC code, GSTIN, and tax rate rules.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSavingTax}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-sm motion-safe:transition-all cursor-pointer disabled:opacity-50"
        >
          {isSavingTax ? <RefreshCw size={13} className="motion-safe:animate-spin" /> : <Save size={13} />}
          <span>{isSavingTax ? 'Saving...' : 'Save Tax Profile'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Legal Name */}
        <div className="space-y-1.5">
          <label htmlFor="gst-legal-name" className="text-xs font-bold uppercase tracking-wider text-text-primary">
            Legal Business Name <span className="text-danger-text">*</span>
          </label>
          <input id="gst-legal-name" name="legalName" maxLength={100}
            type="text"
            value={config.legalName}
            onChange={(e) => updateField({ legalName: e.target.value })}
            className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs sm:text-sm text-text-primary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
            required
          />
        </div>

        {/* Trade Name */}
        <div className="space-y-1.5">
          <label htmlFor="gst-trade-name" className="text-xs font-bold uppercase tracking-wider text-text-primary">
            Trade Brand Name <span className="text-danger-text">*</span>
          </label>
          <input id="gst-trade-name" name="tradeName" maxLength={100}
            type="text"
            value={config.tradeName}
            onChange={(e) => updateField({ tradeName: e.target.value })}
            className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs sm:text-sm text-text-primary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
            required
          />
        </div>

        {/* Office Address */}
        <div className="space-y-1.5 md:col-span-2">
          <label htmlFor="gst-billing-address" className="text-xs font-bold uppercase tracking-wider text-text-primary">
            Registered Office Address <span className="text-danger-text">*</span>
          </label>
          <input id="gst-billing-address" name="billingAddress" maxLength={250}
            type="text"
            value={config.billingAddress}
            onChange={(e) => updateField({ billingAddress: e.target.value })}
            className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs sm:text-sm text-text-primary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
            required
          />
        </div>

        {/* State & City & PIN */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:col-span-2">
          <div className="space-y-1.5">
            <label htmlFor="gst-city" className="text-xs font-bold uppercase tracking-wider text-text-primary">City</label>
            <input id="gst-city" name="city" maxLength={100}
              type="text"
              value={config.city}
              onChange={(e) => updateField({ city: e.target.value })}
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="gst-state-select" className="text-xs font-bold uppercase tracking-wider text-text-primary">State & Code</label>
            <SearchableCombobox
              id="gst-state-select"
              options={INDIAN_GST_STATES_AND_UTS.map((s): ComboboxOption => ({
                value: s.name,
                label: `${s.name} (${s.code})`,
                subLabel: `Code ${s.code}`,
              }))}
              value={config.state}
              onChange={(val) => {
                const matched = INDIAN_GST_STATES_AND_UTS.find((s) => s.name === val);
                updateField({
                  state: val,
                  stateCode: matched?.code ?? config.stateCode,
                });
              }}
              placeholder="Select State & Code"
              searchPlaceholder="Search state or code..."
              clearable={false}
              countLabel="states"
              data-testid="superadmin-settings-gst-state-select"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="gst-pin-code" className="text-xs font-bold uppercase tracking-wider text-text-primary">PIN Code</label>
            <input id="gst-pin-code" name="pinCode" maxLength={6}
              type="text"
              inputMode="numeric"
              pattern="^[0-9]{6}$"
              value={config.pinCode}
              onChange={(e) => updateField({ pinCode: e.target.value.replace(/\D/g, '') })}
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
            />
          </div>
        </div>

        {/* GSTIN & SAC Code */}
        <div className="space-y-1.5">
          <label htmlFor="gst-gstin" className="text-xs font-bold uppercase tracking-wider text-text-primary">
            15-Digit GSTIN <span className="text-danger-text">*</span>
          </label>
          <input id="gst-gstin" name="gstin" maxLength={15}
            type="text"
            value={config.gstin}
            onChange={(e) => updateField({ gstin: e.target.value.toUpperCase() })}
            className="w-full rounded-xl border border-border bg-input px-3.5 py-2 font-mono text-xs sm:text-sm text-primary-text focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
            required
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="gst-sac-code" className="text-xs font-bold uppercase tracking-wider text-text-primary">
            SAC Code (SaaS Provisioning) <span className="text-danger-text">*</span>
          </label>
          <input id="gst-sac-code" name="sacCode" maxLength={30}
            type="text"
            value={config.sacCode}
            onChange={(e) => updateField({ sacCode: e.target.value })}
            className="w-full rounded-xl border border-border bg-input px-3.5 py-2 font-mono text-xs sm:text-sm text-text-primary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
            required
          />
        </div>

        {/* Tax Rates */}
        <div className="p-3.5 rounded-xl border border-border bg-surface md:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-text-primary">GST Slab Rates</span>
            <span className="text-xs text-text-secondary">Intra-State: CGST+SGST | Inter-State: IGST</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="p-2.5 rounded-lg bg-input border border-border text-center">
              <span className="text-xs text-text-secondary block font-semibold">CGST Rate</span>
              <span className="text-sm font-bold text-success-text font-mono">{config.cgstRate}%</span>
            </div>
            <div className="p-2.5 rounded-lg bg-input border border-border text-center">
              <span className="text-xs text-text-secondary block font-semibold">SGST Rate</span>
              <span className="text-sm font-bold text-success-text font-mono">{config.sgstRate}%</span>
            </div>
            <div className="p-2.5 rounded-lg bg-input border border-border text-center">
              <span className="text-xs text-text-secondary block font-semibold">IGST Rate</span>
              <span className="text-sm font-bold text-primary-text font-mono">{config.igstRate}%</span>
            </div>
          </div>
        </div>

        {/* Invoice Numbering Prefix */}
        <div className="space-y-1.5">
          <label htmlFor="gst-invoice-prefix" className="text-xs font-bold uppercase tracking-wider text-text-primary">
            Invoice Numbering Prefix
          </label>
          <input id="gst-invoice-prefix" name="invoicePrefix" maxLength={30}
            type="text"
            value={config.invoicePrefix}
            onChange={(e) => updateField({ invoicePrefix: e.target.value })}
            className="w-full rounded-xl border border-border bg-input px-3.5 py-2 font-mono text-xs sm:text-sm text-text-primary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
          />
        </div>

        {/* Tax Mode */}
        <div className="space-y-1.5">
          <label htmlFor="gst-tax-calc-mode" className="text-xs font-bold uppercase tracking-wider text-text-primary">
            Tax Calculation Mode
          </label>
          <select
            id="gst-tax-calc-mode"
            name="taxCalculationMode"
            value={config.taxCalculationMode}
            onChange={(e) => updateField({ taxCalculationMode: e.target.value as SuperadminGstTaxSettingsState['taxCalculationMode'] })}
            className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs sm:text-sm text-text-primary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
          >
            <option value="exclusive">Exclusive (Tax added on top of base plan price)</option>
            <option value="inclusive">Inclusive (Base plan price already includes GST)</option>
          </select>
        </div>
      </div>
    </div>
  );
};
