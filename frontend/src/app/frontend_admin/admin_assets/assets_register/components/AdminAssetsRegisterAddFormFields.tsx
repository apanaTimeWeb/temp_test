'use client';

import { ADMIN_ASSET_AMC_STATUSES, ADMIN_ASSET_CATEGORIES } from '@/app/frontend_admin/admin_assets/assets_register/constants/admin_assets_register.constants';
import type { AdminAssetAmcStatus, AdminAssetCategory } from '@/app/frontend_admin/admin_assets/assets_register/types/AdminAssetsRegisterTypes';
import { useTranslations } from 'next-intl';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface AdminAssetsRegisterAddFormFieldsProps {
  assetCode: string;
  setAssetCode: (val: string) => void;
  name: string;
  setName: (val: string) => void;
  category: AdminAssetCategory;
  setCategory: (val: AdminAssetCategory) => void;
  branchId: string;
  setBranchId: (val: string) => void;
  branches: Array<{ id: string; name: string }>;
  locationWithinBranch: string;
  setLocationWithinBranch: (val: string) => void;
  purchaseCostRupees: string;
  setPurchaseCostRupees: (val: string) => void;
  purchaseDate: string;
  setPurchaseDate: (val: string) => void;
  warrantyExpiryDate: string;
  setWarrantyExpiryDate: (val: string) => void;
  vendorName: string;
  setVendorName: (val: string) => void;
  vendorContact: string;
  setVendorContact: (val: string) => void;
  amcStatus: AdminAssetAmcStatus;
  setAmcStatus: (val: AdminAssetAmcStatus) => void;
  serialNumber: string;
  setSerialNumber: (val: string) => void;
  notes: string;
  setNotes: (val: string) => void;
}

export function AdminAssetsRegisterAddFormFields({
  assetCode,
  setAssetCode,
  name,
  setName,
  category,
  setCategory,
  branchId,
  setBranchId,
  branches,
  locationWithinBranch,
  setLocationWithinBranch,
  purchaseCostRupees,
  setPurchaseCostRupees,
  purchaseDate,
  setPurchaseDate,
  warrantyExpiryDate,
  setWarrantyExpiryDate,
  vendorName,
  setVendorName,
  vendorContact,
  setVendorContact,
  amcStatus,
  setAmcStatus,
  serialNumber,
  setSerialNumber,
  notes,
  setNotes,
}: AdminAssetsRegisterAddFormFieldsProps) {
  const t = useTranslations('ADMIN_ASSETS_REGISTER');
  const tModal = useTranslations('ADMIN_ASSETS_REGISTER.MODAL_ADD');

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
        {/* Tag / Code */}
        <div className="space-y-1">
          <label htmlFor="modal-asset-code" className="font-semibold text-text-primary">
            {tModal('ASSET_CODE_LABEL')} *
          </label>
          <input maxLength={40}
            id="modal-asset-code"
            type="text"
            required
            value={assetCode}
            onChange={(e) => setAssetCode(e.target.value)}
            placeholder={tModal('ASSET_CODE_PLACEHOLDER')}
            className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary uppercase font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        {/* Name */}
        <div className="space-y-1">
          <label htmlFor="modal-asset-name" className="font-semibold text-text-primary">
            {tModal('NAME_LABEL')} *
          </label>
          <input maxLength={120}
            id="modal-asset-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={tModal('NAME_PLACEHOLDER')}
            className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        {/* Category */}
        <div className="space-y-1">
          <label htmlFor="modal-asset-cat" className="font-semibold text-text-primary">
            {tModal('CATEGORY_LABEL')} *
          </label>
          <SearchableCombobox
            id="modal-asset-cat"
            options={ADMIN_ASSET_CATEGORIES.map((c): ComboboxOption => ({
              value: c,
              label: t(`CATEGORIES.${c}`),
            }))}
            value={category}
            onChange={(val) => setCategory(val as AdminAssetCategory)}
            placeholder={tModal('CATEGORY_PLACEHOLDER')}
            searchPlaceholder={tModal('CATEGORY_SEARCH')}
            clearable={false}
            countLabel={tModal('CATEGORY_COUNT')}
          />
        </div>

        {/* Branch */}
        <div className="space-y-1">
          <label htmlFor="modal-asset-branch" className="font-semibold text-text-primary">
            {tModal('BRANCH_LABEL')} *
          </label>
          <SearchableCombobox
            id="modal-asset-branch"
            options={branches.map((b): ComboboxOption => ({
              value: b.id,
              label: b.name,
            }))}
            value={branchId}
            onChange={setBranchId}
            placeholder={tModal('BRANCH_PLACEHOLDER')}
            searchPlaceholder={tModal('BRANCH_SEARCH')}
            clearable={false}
            countLabel={tModal('BRANCH_COUNT')}
          />
        </div>

        {/* Location in Branch */}
        <div className="space-y-1">
          <label htmlFor="modal-asset-loc" className="font-semibold text-text-primary">
            {tModal('LOCATION_LABEL')} *
          </label>
          <input maxLength={120}
            id="modal-asset-loc"
            type="text"
            required
            value={locationWithinBranch}
            onChange={(e) => setLocationWithinBranch(e.target.value)}
            placeholder={tModal('LOCATION_PLACEHOLDER')}
            className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        {/* Purchase Cost */}
        <div className="space-y-1">
          <label htmlFor="modal-asset-cost" className="font-semibold text-text-primary">
            {tModal('PURCHASE_COST_LABEL')} *
          </label>
          <input
            id="modal-asset-cost"
            type="number"
            step="any"
            min="0.01"
            required
            value={purchaseCostRupees}
            onChange={(e) => setPurchaseCostRupees(e.target.value)}
            placeholder="48000"
            className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        {/* Purchase Date */}
        <div className="space-y-1">
          <label htmlFor="modal-asset-pdate" className="font-semibold text-text-primary">
            {tModal('PURCHASE_DATE_LABEL')} *
          </label>
          <input
            id="modal-asset-pdate"
            type="date"
            required
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        {/* Warranty Expiry Date */}
        <div className="space-y-1">
          <label htmlFor="modal-asset-wdate" className="font-semibold text-text-primary">
            {tModal('WARRANTY_EXPIRY_LABEL')} *
          </label>
          <input
            id="modal-asset-wdate"
            type="date"
            min={purchaseDate || undefined}
            required
            value={warrantyExpiryDate}
            onChange={(e) => setWarrantyExpiryDate(e.target.value)}
            className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        {/* Vendor Name */}
        <div className="space-y-1">
          <label htmlFor="modal-asset-vname" className="font-semibold text-text-primary">
            {tModal('VENDOR_NAME_LABEL')} *
          </label>
          <input maxLength={120}
            id="modal-asset-vname"
            type="text"
            required
            value={vendorName}
            onChange={(e) => setVendorName(e.target.value)}
            placeholder={tModal('VENDOR_NAME_PLACEHOLDER')}
            className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        {/* Vendor Contact */}
        <div className="space-y-1">
          <label htmlFor="modal-asset-vcontact" className="font-semibold text-text-primary">
            {tModal('VENDOR_CONTACT_LABEL')} *
          </label>
          <input maxLength={64}
            id="modal-asset-vcontact"
            type="text"
            required
            value={vendorContact}
            onChange={(e) => setVendorContact(e.target.value)}
            placeholder={tModal('VENDOR_CONTACT_PLACEHOLDER')}
            className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        {/* Initial AMC status */}
        <div className="space-y-1">
          <label htmlFor="modal-asset-amcstatus" className="font-semibold text-text-primary">
            {tModal('AMC_STATUS_LABEL')} *
          </label>
          <select
            id="modal-asset-amcstatus"
            value={amcStatus}
            onChange={(e) => setAmcStatus(e.target.value as AdminAssetAmcStatus)}
            className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {ADMIN_ASSET_AMC_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`AMC_STATUS.${s}`)}
              </option>
            ))}
          </select>
        </div>

        {/* Serial Number */}
        <div className="space-y-1">
          <label htmlFor="modal-asset-serial" className="font-semibold text-text-primary">
            {tModal('SERIAL_LABEL')}
          </label>
          <input maxLength={120}
            id="modal-asset-serial"
            type="text"
            value={serialNumber}
            onChange={(e) => setSerialNumber(e.target.value)}
            placeholder={tModal('SERIAL_PLACEHOLDER')}
            className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-1 text-xs">
        <label htmlFor="modal-asset-notes" className="font-semibold text-text-primary">
          {tModal('NOTES_LABEL')}
        </label>
        <textarea maxLength={1000}
          id="modal-asset-notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={tModal('NOTES_PLACEHOLDER')}
          className="w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        />
      </div>
    </>
  );
}

export default AdminAssetsRegisterAddFormFields;

