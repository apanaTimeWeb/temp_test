'use client';
// RESPONSIBILITY: Accessible Edit & Retire/Dispose modal for existing branch assets calling PATCH /:id.

import {
  MANAGER_ASSETS_REGISTER_CATEGORIES,
  MANAGER_ASSETS_REGISTER_LIMITS,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/constants/ManagerAssetsRegisterConstants';
import { useManagerAssetsRegisterDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/assets_register/hooks/useManagerAssetsRegisterDialogA11y';
import type {
  ManagerAssetsRegisterAsset,
  ManagerAssetsRegisterUpdatePayload,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { parseManagerAssetsDecimalToMinor } from '@/app/frontend_manager/manager_accounts_assets/assets_register/utils/ManagerAssetsRegisterFormatting';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Archive, Loader2, Pencil, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

interface ManagerAssetsRegisterEditModalProps {
  asset: ManagerAssetsRegisterAsset | null;
  isSaving: boolean;
  categoryLabel: (category: string) => string;
  onClose: () => void;
  onSave: (asset: ManagerAssetsRegisterAsset, patch: ManagerAssetsRegisterUpdatePayload) => Promise<boolean>;
}

function getCurrencyDecimals(currencyCode?: string): number {
  const code = (currencyCode || 'INR').trim().toUpperCase();
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

export function ManagerAssetsRegisterEditModal({
  asset,
  isSaving,
  categoryLabel,
  onClose,
  onSave,
}: ManagerAssetsRegisterEditModalProps) {
  const tUi = useTranslations('manager.manager_assets_register.ui');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('AC_HVAC');
  const [location, setLocation] = useState('');
  const [purchaseMajor, setPurchaseMajor] = useState('0');
  const [bookMajor, setBookMajor] = useState('0');
  const [vendorName, setVendorName] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [warrantyExpiryDate, setWarrantyExpiryDate] = useState('');
  const [status, setStatus] = useState<ManagerAssetsRegisterAsset['status']>('active');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const open = Boolean(asset);
  useModalScrollLock(open);
  useManagerAssetsRegisterDialogA11y(open, dialogRef, () => { if (!isSaving) onClose(); });

  useEffect(() => {
    if (!asset) return;
    const decimals = getCurrencyDecimals(asset.currency);
    const divisor = 10 ** decimals;
    setName(asset.name);
    setCategory(asset.category || 'OTHER');
    setLocation(asset.location);
    setPurchaseMajor((asset.purchaseValue / divisor).toFixed(decimals));
    setBookMajor((asset.currentValue / divisor).toFixed(decimals));
    setVendorName(asset.vendorName ?? '');
    setSerialNumber(asset.serialNumber ?? '');
    setWarrantyExpiryDate(asset.warrantyExpiryDate ?? '');
    setStatus(asset.status);
    setNotes(asset.notes ?? '');
    setFormError(null);
  }, [asset]);

  if (!asset) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (name.trim().length < MANAGER_ASSETS_REGISTER_LIMITS.NAME_MIN) {
      setFormError(tUi('validation_name_min'));
      return;
    }
    const decimals = getCurrencyDecimals(asset.currency);
    const costMinor = parseManagerAssetsDecimalToMinor(Number(purchaseMajor || 0), decimals);
    const bookMinor = parseManagerAssetsDecimalToMinor(Number(bookMajor || 0), decimals);
    if (costMinor <= 0) {
      setFormError(tUi('validation_cost_positive'));
      return;
    }
    if (bookMinor > costMinor) {
      setFormError(tUi('validation_book_exceeds_cost'));
      return;
    }
    if (warrantyExpiryDate.trim() && asset.purchaseDate && warrantyExpiryDate.trim() < asset.purchaseDate.slice(0, 10)) {
      setFormError(tUi('validation_warranty_before_purchase'));
      return;
    }
    const backendStatus = status === 'disposed' ? 'DISPOSED' : status === 'maintenance' ? 'UNDER_REPAIR' : 'OPERATIONAL';
    const ok = await onSave(asset, {
      name: name.trim(),
      category: category.trim(),
      locationWithinBranch: location.trim(),
      purchaseCostMinor: costMinor,
      currentBookValueMinor: bookMinor,
      vendorName: vendorName.trim(),
      serialNumber: serialNumber.trim(),
      ...(warrantyExpiryDate.trim() ? { warrantyExpiryDate: warrantyExpiryDate.trim() } : {}),
      notes: notes.trim(),
      status: backendStatus,
    });
    if (ok) onClose();
  };

  const categoryOptions = MANAGER_ASSETS_REGISTER_CATEGORIES.includes(category as (typeof MANAGER_ASSETS_REGISTER_CATEGORIES)[number])
    ? [...MANAGER_ASSETS_REGISTER_CATEGORIES]
    : [category, ...MANAGER_ASSETS_REGISTER_CATEGORIES];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-asset-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !isSaving) onClose(); }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-border pb-3 gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary-text border border-primary flex items-center justify-center shrink-0">
              <Pencil size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="edit-asset-title" className="text-base font-bold text-text-primary">{tUi('edit_modal_title')}</h2>
              <p className="text-xs text-text-secondary font-mono truncate">{asset.assetCode ?? '—'}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label={tUi('close_dialog')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-50"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {formError && (
          <p role="alert" className="rounded-xl border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
            {formError}
          </p>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3" noValidate>
          <div>
            <label htmlFor="edit-asset-name" className="text-xs font-semibold text-text-secondary block mb-1">{tUi('field_name')} *</label>
            <input id="edit-asset-name" maxLength={MANAGER_ASSETS_REGISTER_LIMITS.NAME_MAX} value={name} onChange={(e) => setName(e.target.value)} className="mgr-input w-full min-h-11 text-xs" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-asset-category" className="text-xs font-semibold text-text-secondary block mb-1">{tUi('field_category')} *</label>
              <select id="edit-asset-category" value={category} onChange={(e) => setCategory(e.target.value)} className="mgr-input w-full min-h-11 text-xs">
                {categoryOptions.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="edit-asset-status" className="text-xs font-semibold text-text-secondary block mb-1">{tUi('col_status')} *</label>
              <select id="edit-asset-status" value={status} onChange={(e) => setStatus(e.target.value as ManagerAssetsRegisterAsset['status'])} className="mgr-input w-full min-h-11 text-xs">
                <option value="active">{tUi('status_active')}</option>
                <option value="maintenance">{tUi('status_maintenance')}</option>
                <option value="disposed">{tUi('status_disposed')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-asset-purchase" className="text-xs font-semibold text-text-secondary block mb-1">{tUi('details_purchase_value')}</label>
              <input id="edit-asset-purchase" type="number" min="0.01" step="0.01" value={purchaseMajor} onChange={(e) => setPurchaseMajor(e.target.value)} className="mgr-input w-full min-h-11 text-xs font-mono" />
            </div>
            <div>
              <label htmlFor="edit-asset-book" className="text-xs font-semibold text-text-secondary block mb-1">{tUi('details_book_value')}</label>
              <input id="edit-asset-book" type="number" min="0" step="0.01" value={bookMajor} onChange={(e) => setBookMajor(e.target.value)} className="mgr-input w-full min-h-11 text-xs font-mono" />
            </div>
          </div>

          <div>
            <label htmlFor="edit-asset-location" className="text-xs font-semibold text-text-secondary block mb-1">{tUi('field_location')}</label>
            <input id="edit-asset-location" maxLength={MANAGER_ASSETS_REGISTER_LIMITS.LOCATION_MAX} value={location} onChange={(e) => setLocation(e.target.value)} className="mgr-input w-full min-h-11 text-xs" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-asset-vendor" className="text-xs font-semibold text-text-secondary block mb-1">{tUi('field_vendor')}</label>
              <input id="edit-asset-vendor" maxLength={MANAGER_ASSETS_REGISTER_LIMITS.VENDOR_NAME_MAX} value={vendorName} onChange={(e) => setVendorName(e.target.value)} className="mgr-input w-full min-h-11 text-xs" />
            </div>
            <div>
              <label htmlFor="edit-asset-serial" className="text-xs font-semibold text-text-secondary block mb-1">{tUi('field_serial')}</label>
              <input id="edit-asset-serial" maxLength={MANAGER_ASSETS_REGISTER_LIMITS.SERIAL_NUMBER_MAX} value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} className="mgr-input w-full min-h-11 text-xs font-mono" />
            </div>
          </div>

          <div>
            <label htmlFor="edit-asset-warranty" className="text-xs font-semibold text-text-secondary block mb-1">{tUi('field_warranty_expiry')}</label>
            <input id="edit-asset-warranty" type="date" min={asset.purchaseDate ? asset.purchaseDate.slice(0, 10) : undefined} value={warrantyExpiryDate} onChange={(e) => setWarrantyExpiryDate(e.target.value)} className="mgr-input w-full min-h-11 text-xs" />
          </div>

          <div>
            <label htmlFor="edit-asset-notes" className="text-xs font-semibold text-text-secondary block mb-1">{tUi('field_notes')}</label>
            <textarea id="edit-asset-notes" maxLength={MANAGER_ASSETS_REGISTER_LIMITS.NOTES_MAX} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="mgr-input w-full text-xs" />
          </div>

          {status === 'disposed' && (
            <div className="rounded-xl border border-warning bg-warning-bg px-3 py-2 text-xs text-warning-text flex items-center gap-2">
              <Archive size={16} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{tUi('retire_warning_note')}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
            <button type="button" disabled={isSaving} onClick={onClose} className="min-h-11 px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50">
              {tUi('cancel')}
            </button>
            <button type="submit" disabled={isSaving} className="shadow-card bg-primary border-primary text-on-primary inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border hover:opacity-95 cursor-pointer disabled:opacity-50">
              {isSaving && <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
              <span>{isSaving ? tUi('saving') : tUi('save_changes')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
