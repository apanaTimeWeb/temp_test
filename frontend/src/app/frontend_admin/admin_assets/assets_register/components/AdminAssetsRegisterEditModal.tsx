'use client';

// RESPONSIBILITY: Modal dialog for editing an existing asset's core details and status (AD-U13-B01).

import {
  ADMIN_ASSET_CATEGORIES,
  ADMIN_ASSET_STATUSES,
} from '@/app/frontend_admin/admin_assets/assets_register/constants/admin_assets_register.constants';
import type {
  AdminAssetCategory,
  AdminAssetRecord,
  AdminAssetStatus,
  UpdateAssetPayload,
} from '@/app/frontend_admin/admin_assets/assets_register/types/AdminAssetsRegisterTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Loader2, Pencil, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

interface AdminAssetsRegisterEditModalProps {
  asset: AdminAssetRecord | null;
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: UpdateAssetPayload) => Promise<boolean>;
}

export function AdminAssetsRegisterEditModal({
  asset, isOpen, isSubmitting, onClose, onSubmit,
}: AdminAssetsRegisterEditModalProps) {
  const t = useTranslations('ADMIN_ASSETS_REGISTER');
  const tEdit = useTranslations('ADMIN_ASSETS_REGISTER.MODAL_EDIT');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AdminAssetCategory>('ELECTRONICS');
  const [locationWithinBranch, setLocationWithinBranch] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [vendorContact, setVendorContact] = useState('');
  const [warrantyExpiryDate, setWarrantyExpiryDate] = useState('');
  const [purchaseCostRupees, setPurchaseCostRupees] = useState('');
  const [status, setStatus] = useState<AdminAssetStatus>('OPERATIONAL');
  const [serialNumber, setSerialNumber] = useState('');
  const [bookValueRupees, setBookValueRupees] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!asset || !isOpen) return;
    setName(asset.name ?? '');
    setCategory(asset.category);
    setLocationWithinBranch(asset.locationWithinBranch === '—' ? '' : (asset.locationWithinBranch ?? ''));
    setVendorName(asset.vendorName === '—' ? '' : (asset.vendorName ?? ''));
    setVendorContact(asset.vendorContact ?? '');
    setWarrantyExpiryDate(asset.warrantyExpiryDate ?? '');
    setPurchaseCostRupees(String(Math.round((asset.purchaseCost ?? 0) / 100)));
    setStatus(asset.status);
    setSerialNumber(asset.serialNumber ?? '');
    setBookValueRupees(String(Math.round((asset.currentBookValue ?? 0) / 100)));
    setNotes(asset.notes ?? '');
    setError(null);
  }, [asset, isOpen]);

  if (!isOpen || !asset) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError(tEdit('VALIDATION_NAME')); return; }
    if (!vendorName.trim()) { setError(tEdit('VALIDATION_VENDOR')); return; }
    const parsedCost = Number(purchaseCostRupees);
    if (purchaseCostRupees.trim() === '' || !Number.isFinite(parsedCost) || parsedCost < 0) { setError(tEdit('VALIDATION_COST')); return; }
    const parsedBook = bookValueRupees.trim() === '' ? undefined : Number(bookValueRupees);
    if (parsedBook !== undefined && (!Number.isFinite(parsedBook) || parsedBook < 0)) { setError(tEdit('VALIDATION_BOOK_VALUE')); return; }
    const costMinor = Math.round(parsedCost * 100);
    const bookMinor = parsedBook !== undefined ? Math.round(parsedBook * 100) : undefined;
    if (bookMinor !== undefined && bookMinor > costMinor) { setError(tEdit('VALIDATION_BOOK_GT_COST')); return; }
    if (warrantyExpiryDate && asset.purchaseDate && warrantyExpiryDate < asset.purchaseDate) { setError(tEdit('VALIDATION_WARRANTY_ORDER')); return; }
    setError(null);
    const payload: UpdateAssetPayload = {
      assetId: asset.id,
      name: name.trim(),
      category,
      locationWithinBranch: locationWithinBranch.trim() || undefined,
      vendorName: vendorName.trim(),
      vendorContact: vendorContact.trim(),
      ...(warrantyExpiryDate ? { warrantyExpiryDate } : {}),
      purchaseCostMinor: String(costMinor),
      status,
      serialNumber: serialNumber.trim(),
      ...(bookMinor !== undefined ? { currentBookValueMinor: String(bookMinor) } : {}),
      notes: notes.trim(),
    };
    if (await onSubmit(payload)) onClose();
  };

  const inputCls = 'w-full min-h-11 rounded-lg border border-border bg-input px-3 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen && !isSubmitting) onClose(); }}>
      <DialogContent className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-6 shadow-dialog">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Pencil size={18} className="text-primary-text" aria-hidden="true" />
            <div>
              <DialogTitle className="text-base font-bold text-text-primary">{tEdit('TITLE', { code: asset.assetCode })}</DialogTitle>
              <DialogDescription className="text-xs text-text-secondary">{tEdit('DESCRIPTION')}</DialogDescription>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={isSubmitting} aria-label={tEdit('CLOSE_ARIA')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1.5 text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={(e) => { void handleSave(e); }} className="mt-4 space-y-3 text-xs">
          {error && <p role="alert" className="rounded-lg border border-danger bg-danger-bg p-2.5 text-danger-text">{error}</p>}
          <div>
            <label htmlFor="edit-asset-name" className="block font-semibold text-text-secondary mb-1">{tEdit('NAME_LABEL')}</label>
            <input id="edit-asset-name" type="text" maxLength={120} required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-asset-category" className="block font-semibold text-text-secondary mb-1">{tEdit('CATEGORY_LABEL')}</label>
              <select id="edit-asset-category" value={category} onChange={(e) => setCategory(e.target.value as AdminAssetCategory)} className={inputCls}>
                {ADMIN_ASSET_CATEGORIES.map((c) => <option key={c} value={c}>{t(`CATEGORIES.${c}`)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="edit-asset-status" className="block font-semibold text-text-secondary mb-1">{tEdit('STATUS_LABEL')}</label>
              <select id="edit-asset-status" value={status} onChange={(e) => setStatus(e.target.value as AdminAssetStatus)} className={inputCls}>
                {ADMIN_ASSET_STATUSES.map((s) => <option key={s} value={s}>{t(`STATUS.${s}`)}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-asset-location" className="block font-semibold text-text-secondary mb-1">{tEdit('LOCATION_LABEL')}</label>
              <input id="edit-asset-location" type="text" maxLength={120} value={locationWithinBranch} onChange={(e) => setLocationWithinBranch(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="edit-asset-serial" className="block font-semibold text-text-secondary mb-1">{tEdit('SERIAL_LABEL')}</label>
              <input id="edit-asset-serial" type="text" maxLength={120} value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} className={`${inputCls} font-mono`} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-asset-vendor" className="block font-semibold text-text-secondary mb-1">{tEdit('VENDOR_NAME_LABEL')}</label>
              <input id="edit-asset-vendor" type="text" maxLength={120} required value={vendorName} onChange={(e) => setVendorName(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="edit-asset-vendor-contact" className="block font-semibold text-text-secondary mb-1">{tEdit('VENDOR_CONTACT_LABEL')}</label>
              <input id="edit-asset-vendor-contact" type="text" maxLength={64} value={vendorContact} onChange={(e) => setVendorContact(e.target.value)} className={inputCls} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-asset-purchasecost" className="block font-semibold text-text-secondary mb-1">{tEdit('PURCHASE_COST_LABEL')}</label>
              <input id="edit-asset-purchasecost" type="number" min="0" step="0.01" required value={purchaseCostRupees} onChange={(e) => setPurchaseCostRupees(e.target.value)} className={`${inputCls} font-mono`} />
            </div>
            <div>
              <label htmlFor="edit-asset-bookvalue" className="block font-semibold text-text-secondary mb-1">{tEdit('BOOK_VALUE_LABEL')}</label>
              <input id="edit-asset-bookvalue" type="number" min="0" step="0.01" value={bookValueRupees} onChange={(e) => setBookValueRupees(e.target.value)} className={`${inputCls} font-mono`} />
            </div>
          </div>
            <div>
              <label htmlFor="edit-asset-warranty" className="block font-semibold text-text-secondary mb-1">{tEdit('WARRANTY_EXPIRY_LABEL')}</label>
              <input id="edit-asset-warranty" type="date" min={asset.purchaseDate ? asset.purchaseDate.slice(0, 10) : undefined} value={warrantyExpiryDate} onChange={(e) => setWarrantyExpiryDate(e.target.value)} className={inputCls} />
            </div>
          <div>
            <label htmlFor="edit-asset-notes" className="block font-semibold text-text-secondary mb-1">{tEdit('NOTES_LABEL')}</label>
            <textarea id="edit-asset-notes" rows={2} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg border border-border bg-input p-2.5 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
          </div>
          <DialogFooter className="flex justify-end gap-2 pt-3 border-t border-border">
            <button type="button" onClick={onClose} disabled={isSubmitting} className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">{tEdit('CANCEL')}</button>
            <button type="submit" disabled={isSubmitting} data-testid="admin-asset-edit-save-btn" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50">
              {isSubmitting && <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />}
              <span>{tEdit('SAVE')}</span>
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AdminAssetsRegisterEditModal;
