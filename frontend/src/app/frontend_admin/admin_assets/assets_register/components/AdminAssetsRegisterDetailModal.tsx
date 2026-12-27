'use client';

import {
  ADMIN_ASSET_AMC_STATUSES,
  ADMIN_ASSET_CATEGORIES,
  ADMIN_ASSET_STATUSES,
} from '@/app/frontend_admin/admin_assets/assets_register/constants/admin_assets_register.constants';
import type { AdminAssetRecord } from '@/app/frontend_admin/admin_assets/assets_register/types/AdminAssetsRegisterTypes';
import {
  formatAssetDate,
  formatPaiseToRupees,
  getDaysUntilExpiry,
  isExpiringSoon,
} from '@/app/frontend_admin/admin_assets/assets_register/utils/AdminAssetsRegisterFormatters';
import { buildAssetDetailPrintHtml } from '@/app/frontend_admin/admin_assets/assets_register/utils/adminAssetsRegisterPrintCard';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { displayValue } from '@/lib/display_value';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';
import {
  Building2, Clock, Cpu, IndianRupee, MapPin, Pencil, Phone, Printer,
  Share2, ShieldCheck, Tag, Trash2, Wrench, X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

const CATEGORY_SET = new Set<string>(ADMIN_ASSET_CATEGORIES);
const STATUS_SET = new Set<string>(ADMIN_ASSET_STATUSES);
const AMC_STATUS_SET = new Set<string>(ADMIN_ASSET_AMC_STATUSES);

interface AdminAssetsRegisterDetailModalProps {
  asset: AdminAssetRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onManageAmc?: (asset: AdminAssetRecord) => void;
  onEdit?: (asset: AdminAssetRecord) => void;
  onDelete?: (asset: AdminAssetRecord) => void;
}

export function AdminAssetsRegisterDetailModal({
  asset, isOpen, onClose, onManageAmc, onEdit, onDelete,
}: AdminAssetsRegisterDetailModalProps) {
  const t = useTranslations('ADMIN_ASSETS_REGISTER');
  const tDet = useTranslations('ADMIN_ASSETS_REGISTER.MODAL_DETAIL');
  if (!isOpen || !asset) return null;

  const expiringSoon = isExpiringSoon(asset.warrantyExpiryDate);
  const daysLeft = getDaysUntilExpiry(asset.warrantyExpiryDate);
  const categoryLabel = CATEGORY_SET.has(asset.category) ? t(`CATEGORIES.${asset.category}`) : displayValue(asset.category);
  const statusLabel = STATUS_SET.has(asset.status) ? t(`STATUS.${asset.status}`) : displayValue(asset.status);
  const amcStatusLabel = AMC_STATUS_SET.has(asset.amcStatus) ? t(`AMC_STATUS.${asset.amcStatus}`) : displayValue(asset.amcStatus);

  const handlePrint = () => {
    if (typeof window === 'undefined') return;
    const printWindow = window.open('', '_blank', 'width=750,height=800');
    if (!printWindow) {
      window.print();
      return;
    }
    printWindow.opener = null;
    printWindow.document.write(buildAssetDetailPrintHtml(asset));
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 250);
  };

  const handleShareWhatsApp = () => {
    const rawText = `*Library Capital Asset Spec Sheet*\nAsset: ${displayValue(asset.name)}\nTag: ${displayValue(asset.assetCode)}\nBranch: ${displayValue(asset.branchName)} (${displayValue(asset.locationWithinBranch)})\nCategory: ${categoryLabel}\nPurchase Cost: ${formatPaiseToRupees(asset.purchaseCost)}\nWarranty Expiry: ${formatAssetDate(asset.warrantyExpiryDate)}\nAMC Status: ${amcStatusLabel}\nLast Serviced: ${formatAssetDate(asset.lastServiceDate)}\nVendor: ${displayValue(asset.vendorName)} (${displayValue(asset.vendorContact)})\nStatus: ${statusLabel}`;
    const popup = window.open(`https://wa.me/?text=${encodeURIComponent(rawText)}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    if (asset.vendorContact) {
      recordAdminManualWhatsappDispatch({ recipientPhone: asset.vendorContact, messageContent: rawText, messageType: 'asset_vendor', branchId: asset.branchId });
    }
  };

  const statusCls =
    asset.status === 'OPERATIONAL'
      ? 'border-success bg-success-bg text-success-text'
      : asset.status === 'MAINTENANCE_REQUIRED' || asset.status === 'UNDER_REPAIR'
        ? 'border-warning bg-warning-bg text-warning-text'
        : 'border-border bg-surface-highlight text-text-secondary';

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="relative w-full max-w-2xl rounded-2xl border border-border bg-overlay shadow-dialog overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-border bg-surface-highlight px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-focus bg-primary-subtle text-primary-text">
              <Cpu className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base font-bold text-text-primary">{tDet('TITLE')}</DialogTitle>
                <span className="rounded bg-primary-subtle border border-border-focus px-2 py-0.5 text-xs font-mono font-bold text-primary-text">
                  {displayValue(asset.assetCode)}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">{tDet('SUBTITLE')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tDet('CLOSE_ARIA')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-2 text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-highlight px-2.5 py-0.5 text-xs font-semibold text-text-secondary mb-1.5">
                  <Tag className="h-3 w-3 text-primary-text" aria-hidden="true" />
                  {categoryLabel}
                </span>
                <h2 className="text-lg font-bold text-text-primary">{displayValue(asset.name)}</h2>
                {asset.serialNumber && (
                  <p className="text-xs font-mono text-text-secondary mt-0.5">
                    {tDet('SERIAL_NO')} <span className="text-text-primary font-semibold">{displayValue(asset.serialNumber)}</span>
                  </p>
                )}
              </div>
              <div className="self-start sm:self-center">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${statusCls}`}>
                  <span className="h-2 w-2 rounded-full bg-current motion-safe:animate-pulse" aria-hidden="true" />
                  {statusLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-border bg-card p-3.5 space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1">
                <IndianRupee className="h-3 w-3 text-success-text" aria-hidden="true" />
                {tDet('ORIGINAL_PURCHASE')}
              </span>
              <p className="text-lg font-mono font-bold tabular-nums text-text-primary">{formatPaiseToRupees(asset.purchaseCost)}</p>
              <p className="text-xs text-text-secondary">{tDet('PURCHASE_DATE_PREFIX')} {formatAssetDate(asset.purchaseDate)}</p>
            </div>

            <div className="rounded-xl border border-border bg-card p-3.5 space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1">
                <IndianRupee className="h-3 w-3 text-info-text" aria-hidden="true" />
                {tDet('BOOK_VALUE')}
              </span>
              <p className="text-lg font-mono font-bold tabular-nums text-text-primary">{formatPaiseToRupees(asset.currentBookValue)}</p>
              <p className="text-xs text-text-secondary">{tDet('BOOK_VALUE_SUB')}</p>
            </div>

            <div className="rounded-xl border border-border bg-card p-3.5 space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-warning-text" aria-hidden="true" />
                {tDet('WARRANTY_STATUS')}
              </span>
              <p className="text-sm font-mono font-bold tabular-nums text-text-primary">{formatAssetDate(asset.warrantyExpiryDate)}</p>
              {expiringSoon ? (
                <span className="inline-flex items-center gap-1 rounded bg-warning-bg border border-warning px-1.5 py-0.5 text-xs font-bold text-warning-text">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {t('TABLE.EXPIRES_IN', { days: daysLeft ?? 0 })}
                </span>
              ) : daysLeft === null ? (
                <span className="text-xs text-text-secondary font-medium">—</span>
              ) : daysLeft < 0 ? (
                <span className="text-xs text-danger-text font-semibold">{t('TABLE.EXPIRED')}</span>
              ) : (
                <span className="text-xs text-success-text font-semibold">{t('TABLE.VALID')}</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-secondary">
                <Building2 className="h-3.5 w-3.5 text-primary-text" aria-hidden="true" />
                {tDet('BRANCH_PLACEMENT')}
              </div>
              <div className="space-y-1.5 text-xs">
                <div>
                  <span className="text-text-secondary">{tDet('BRANCH_LABEL')}</span>
                  <p className="font-bold text-text-primary text-sm">{displayValue(asset.branchName)}</p>
                </div>
                <div>
                  <span className="text-text-secondary">{tDet('LOCATION_LABEL')}</span>
                  <p className="font-semibold text-text-primary flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-success-text" aria-hidden="true" />
                    {displayValue(asset.locationWithinBranch)}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-secondary">
                <Phone className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
                {tDet('PRIMARY_VENDOR')}
              </div>
              <div className="space-y-1.5 text-xs">
                <div>
                  <span className="text-text-secondary">{tDet('SUPPLIER_LABEL')}</span>
                  <p className="font-bold text-text-primary text-sm">{displayValue(asset.vendorName)}</p>
                </div>
                <div>
                  <span className="text-text-secondary">{tDet('CONTACT_LABEL')}</span>
                  <p className="font-mono font-bold text-text-primary text-sm mt-0.5">{displayValue(asset.vendorContact)}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-secondary">
                <Wrench className="h-3.5 w-3.5 text-warning-text" aria-hidden="true" />
                {tDet('AMC_SECTION')}
              </div>
              <span className="rounded-full px-2.5 py-0.5 text-xs font-bold border border-border bg-surface-highlight text-text-primary">
                {amcStatusLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-1">
              <div>
                <span className="text-text-secondary">{tDet('AMC_PROVIDER')}</span>
                <p className="font-semibold text-text-primary">{displayValue(asset.amcVendorName, tDet('NOT_CONTRACTED'))}</p>
                {asset.amcVendorContact && (
                  <p className="font-mono text-text-secondary text-xs">{displayValue(asset.amcVendorContact)}</p>
                )}
              </div>
              <div>
                <span className="text-text-secondary">{tDet('RENEWAL_DUE')}</span>
                <p className="font-semibold tabular-nums text-text-primary">{formatAssetDate(asset.amcExpiryDate)}</p>
              </div>
              <div>
                <span className="text-text-secondary">{tDet('LAST_SERVICED')}</span>
                <p className="font-semibold tabular-nums text-text-primary">{displayValue(asset.lastServiceDate ? formatAssetDate(asset.lastServiceDate) : null)}</p>
              </div>
              <div>
                <span className="text-text-secondary">{tDet('NEXT_SERVICE')}</span>
                <p className="font-semibold tabular-nums text-text-primary">{formatAssetDate(asset.nextScheduledServiceDate)}</p>
              </div>
            </div>

            {asset.notes && (
              <div className="rounded-lg bg-surface-highlight p-3 text-xs border border-border text-text-secondary mt-2">
                <strong className="text-text-primary">{tDet('MAINTENANCE_NOTES')} </strong>
                {displayValue(asset.notes)}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-highlight px-6 py-4">
          <div className="flex items-center gap-2">
            <button type="button" onClick={handlePrint} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">
              <Printer className="h-4 w-4" aria-hidden="true" />
              {tDet('PRINT_CARD')}
            </button>
            <button type="button" onClick={handleShareWhatsApp} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-success bg-success-bg px-3 py-2 text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity">
              <Share2 className="h-4 w-4" aria-hidden="true" />
              {tDet('WHATSAPP')}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onEdit && (
              <button type="button" data-testid="admin-asset-edit-btn" onClick={() => { onClose(); onEdit(asset); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">
                <Pencil className="h-4 w-4" aria-hidden="true" /> {tDet('EDIT')}
              </button>
            )}
            {onDelete && (
              <button type="button" data-testid="admin-asset-delete-btn" onClick={() => { onClose(); onDelete(asset); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity">
                <Trash2 className="h-4 w-4" aria-hidden="true" /> {tDet('DELETE')}
              </button>
            )}
            {onManageAmc && (
              <button type="button" onClick={() => { onClose(); onManageAmc(asset); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card">
                <Wrench className="h-4 w-4" aria-hidden="true" /> {tDet('MANAGE_AMC')}
              </button>
            )}
            <button type="button" onClick={onClose} className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">{tDet('CLOSE')}</button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default AdminAssetsRegisterDetailModal;
