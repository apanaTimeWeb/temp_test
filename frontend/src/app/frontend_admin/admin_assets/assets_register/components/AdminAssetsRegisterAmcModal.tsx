// components/AdminAssetsRegisterAmcModal.tsx
'use client';
import { ADMIN_ASSET_AMC_STATUSES } from '@/app/frontend_admin/admin_assets/assets_register/constants/admin_assets_register.constants';
import type {
AdminAssetAmcStatus,
AdminAssetRecord,
UpdateAmcPayload,
} from '@/app/frontend_admin/admin_assets/assets_register/types/AdminAssetsRegisterTypes';
import {
formatAssetDate,
getDaysUntilExpiry,
} from '@/app/frontend_admin/admin_assets/assets_register/utils/AdminAssetsRegisterFormatters';
import { displayValue } from '@/lib/display_value';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { CalendarClock,ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect,useState } from 'react';

interface Props {
  asset: AdminAssetRecord | null;
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: UpdateAmcPayload) => Promise<boolean>;
}

export function AdminAssetsRegisterAmcModal({
  asset,
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}: Props) {
  const t = useTranslations('ADMIN_ASSETS_REGISTER');
  const tModal = useTranslations('ADMIN_ASSETS_REGISTER.MODAL_AMC');

  const [amcStatus, setAmcStatus] = useState<AdminAssetAmcStatus>('ACTIVE_AMC');
  const [vendorName, setVendorName] = useState('');
  const [vendorContact, setVendorContact] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [nextServiceDate, setNextServiceDate] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (asset) {
      setAmcStatus(asset.amcStatus);
      setVendorName(asset.amcVendorName ?? (asset.vendorName === '—' ? '' : asset.vendorName));
      setVendorContact(asset.amcVendorContact ?? asset.vendorContact);
      setExpiryDate(asset.amcExpiryDate ?? asset.warrantyExpiryDate);
      setNextServiceDate(asset.nextScheduledServiceDate ?? '');
      setNotes(asset.notes ?? '');
    }
  }, [asset]);

  if (!asset) return null;

  const daysUntilWarranty = getDaysUntilExpiry(asset.warrantyExpiryDate);
  const amcRequired = amcStatus !== 'NOT_APPLICABLE' && amcStatus !== 'EXPIRED_NO_AMC';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: UpdateAmcPayload = {
      assetId: asset.id,
      amcStatus,
      amcVendorName: vendorName.trim(),
      amcVendorContact: vendorContact.trim(),
      amcExpiryDate: expiryDate,
      nextScheduledServiceDate: nextServiceDate.trim() ? nextServiceDate : undefined,
      notes: notes.trim(),
    };

    const success = await onSubmit(payload);
    if (success) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !isSubmitting) onClose(); }}>
      <DialogContent className="max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-primary-text" aria-hidden="true" />
              <DialogTitle>{tModal('TITLE')}</DialogTitle>
            </div>
            <DialogDescription>{tModal('DESCRIPTION')}</DialogDescription>
          </DialogHeader>

          {/* Asset Context Snapshot */}
          <div className="rounded-lg border border-border bg-surface-highlight p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-text-primary">{asset.name}</span>
              <span className="font-mono text-text-secondary">{asset.assetCode}</span>
            </div>
            <div className="text-text-secondary flex justify-between">
              <span>{tModal('BRANCH_SUMMARY', { branch: displayValue(asset.branchName), location: displayValue(asset.locationWithinBranch) })}</span>
              <span>{tModal('WARRANTY_SUMMARY', { date: formatAssetDate(asset.warrantyExpiryDate) })}</span>
            </div>
            {daysUntilWarranty !== null && daysUntilWarranty <= 30 && (
              <div className="rounded bg-warning-bg p-1.5 text-warning-text font-medium">
                {daysUntilWarranty < 0
                  ? tModal('WARRANTY_EXPIRED_WARNING', { days: Math.abs(daysUntilWarranty) })
                  : tModal('WARRANTY_EXPIRING_WARNING', { days: daysUntilWarranty })}
              </div>
            )}
          </div>

          <div className="space-y-3 text-xs">
            {/* AMC Status */}
            <div className="space-y-1">
              <label htmlFor="amc-status" className="font-semibold text-text-primary">
                {tModal('AMC_STATUS_LABEL')} *
              </label>
              <select
                id="amc-status"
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

            {/* Provider */}
            <div className="space-y-1">
              <label htmlFor="amc-vname" className="font-semibold text-text-primary">
                {tModal('AMC_VENDOR_NAME_LABEL')}{amcRequired ? ' *' : ''}
              </label>
              <input maxLength={120}
                id="amc-vname"
                type="text"
                required={amcRequired}
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                placeholder={tModal('AMC_VENDOR_NAME_PLACEHOLDER')}
                className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>

            {/* Contact */}
            <div className="space-y-1">
              <label htmlFor="amc-vcontact" className="font-semibold text-text-primary">
                {tModal('AMC_VENDOR_CONTACT_LABEL')}{amcRequired ? ' *' : ''}
              </label>
              <input maxLength={64}
                id="amc-vcontact"
                type="text"
                required={amcRequired}
                value={vendorContact}
                onChange={(e) => setVendorContact(e.target.value)}
                placeholder={tModal('AMC_VENDOR_CONTACT_PLACEHOLDER')}
                className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {/* Expiry Date */}
              <div className="space-y-1">
                <label htmlFor="amc-expiry" className="font-semibold text-text-primary">
                  {tModal('AMC_EXPIRY_LABEL')}{amcRequired ? ' *' : ''}
                </label>
                <input
                  id="amc-expiry"
                  type="date"
                  min={asset.purchaseDate ? asset.purchaseDate.slice(0, 10) : undefined}
                  required={amcRequired}
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
              </div>

              {/* Next Service Date */}
              <div className="space-y-1">
                <label htmlFor="amc-next-service" className="font-semibold text-text-primary">
                  {tModal('NEXT_SERVICE_LABEL')}
                </label>
                <input
                  id="amc-next-service"
                  type="date"
                  min={asset.purchaseDate ? asset.purchaseDate.slice(0, 10) : undefined}
                  value={nextServiceDate}
                  onChange={(e) => setNextServiceDate(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-1">
              <label htmlFor="amc-notes" className="font-semibold text-text-primary">
                {tModal('NOTES_LABEL')}
              </label>
              <textarea maxLength={1000}
                id="amc-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={tModal('NOTES_PLACEHOLDER')}
                className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {tModal('CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 motion-safe:transition-colors"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{isSubmitting ? tModal('UPDATING') : tModal('SUBMIT')}</span>
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AdminAssetsRegisterAmcModal;

