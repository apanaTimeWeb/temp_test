'use client';
// RESPONSIBILITY: Asset details dialog with barcode tag preview, optional DTO metadata, print, and maintenance handoff.

import { useManagerAssetsRegisterDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/assets_register/hooks/useManagerAssetsRegisterDialogA11y';
import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { encodeAssetCode128B } from '@/app/frontend_manager/manager_accounts_assets/assets_register/utils/ManagerAssetsRegisterBarcode';
import { displayValue } from '@/lib/display_value';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import {
  Archive,
  Calendar,
  CheckCircle2,
  MapPin,
  Package,
  Pencil,
  Printer,
  Tag,
  Wrench,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

interface ManagerAssetsRegisterDetailsModalProps {
  isOpen: boolean;
  asset: ManagerAssetsRegisterAsset | null;
  formatCurrency: (val: number) => string;
  categoryLabel: (category: string) => string;
  statusLabel: (status: ManagerAssetsRegisterAsset['status']) => string;
  onClose: () => void;
  onEditAsset?: (asset: ManagerAssetsRegisterAsset) => void;
  onScheduleMaintenance?: (asset: ManagerAssetsRegisterAsset) => void;
}

export function ManagerAssetsRegisterDetailsModal({
  isOpen,
  asset,
  formatCurrency,
  categoryLabel,
  statusLabel,
  onClose,
  onEditAsset,
  onScheduleMaintenance,
}: ManagerAssetsRegisterDetailsModalProps) {
  const tUi = useTranslations('manager.manager_assets_register.ui');
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useModalScrollLock(isOpen && Boolean(asset));
  useManagerAssetsRegisterDialogA11y(isOpen && Boolean(asset), dialogRef, onClose);

  if (!isOpen || !asset) return null;

  const barcode = encodeAssetCode128B(asset.assetCode || String(asset.id));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="asset-details-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between border-b border-border pb-3 gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary-text border border-primary flex items-center justify-center shrink-0">
              <Package size={20} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-surface-highlight border border-border text-text-secondary">
                  {displayValue(asset.assetCode)}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-surface-highlight border border-border text-text-secondary uppercase font-semibold">
                  {categoryLabel(asset.category)}
                </span>
              </div>
              <h2 id="asset-details-title" className="text-base font-bold text-text-primary mt-1 break-words">
                {asset.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            aria-label={tUi('close_dialog')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-between p-3 rounded-xl bg-surface-highlight border border-border">
          <span className="text-xs text-text-secondary font-medium">{tUi('details_status_label')}</span>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
              asset.status === 'active'
                ? 'bg-success-bg text-success-text border border-success'
                : asset.status === 'maintenance'
                  ? 'bg-warning-bg text-warning-text border border-warning'
                  : 'bg-surface-highlight text-text-secondary border border-border'
            }`}
          >
            {asset.status === 'active' ? (
              <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />
            ) : asset.status === 'maintenance' ? (
              <Wrench size={14} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Archive size={14} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{statusLabel(asset.status)}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
              <MapPin size={14} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
              {tUi('col_location')}
            </span>
            <p className="font-semibold text-text-primary">{displayValue(asset.location)}</p>
          </div>

          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
              <Calendar size={14} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
              {tUi('col_purchase_date')}
            </span>
            <p className="font-semibold text-text-primary">{displayValue(asset.purchaseDate)}</p>
          </div>

          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-xs text-text-secondary font-medium">{tUi('details_purchase_value')}</span>
            <p className="font-semibold text-success-text font-mono text-sm">
              {formatCurrency(asset.purchaseValue)}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
              <Tag size={14} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
              {tUi('details_book_value')}
            </span>
            <p className="font-semibold text-text-primary font-mono text-sm">
              {formatCurrency(asset.currentValue)}
            </p>
          </div>

          {asset.vendorName && (
            <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
              <span className="text-xs text-text-secondary font-medium">{tUi('field_vendor')}</span>
              <p className="font-semibold text-text-primary">{asset.vendorName}</p>
            </div>
          )}

          {asset.serialNumber && (
            <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
              <span className="text-xs text-text-secondary font-medium">{tUi('field_serial')}</span>
              <p className="font-semibold text-text-primary font-mono">{asset.serialNumber}</p>
            </div>
          )}

          {asset.warrantyExpiryDate && (
            <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
              <span className="text-xs text-text-secondary font-medium">{tUi('field_warranty_expiry')}</span>
              <p className="font-semibold text-text-primary font-mono">{asset.warrantyExpiryDate}</p>
            </div>
          )}
        </div>

        {asset.notes && (
          <div className="p-3 rounded-xl bg-surface-highlight border border-border text-xs space-y-1">
            <span className="text-text-secondary font-medium">{tUi('field_notes')}</span>
            <p className="text-text-primary break-words">{asset.notes}</p>
          </div>
        )}

        <div className="p-3.5 rounded-xl bg-surface-highlight border border-dashed border-border flex items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
              <Tag size={14} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
              {tUi('barcode_tag_title')}
            </span>
            <p className="text-xs font-mono text-text-primary font-bold">
              {displayValue(asset.assetCode)}
            </p>
            {asset.serialNumber && (
              <p className="text-xs font-mono text-text-secondary">SN: {asset.serialNumber}</p>
            )}
            <p className="text-xs text-text-secondary">{tUi('barcode_tag_hint')}</p>
          </div>
          <div className="bg-card border border-border rounded-lg p-2 flex flex-col items-center justify-center shrink-0 shadow-card">
            <svg
              role="img"
              aria-label={`${tUi('barcode_tag_title')}: ${asset.assetCode || String(asset.id)}`}
              viewBox={`0 0 ${barcode.totalWidth} 38`}
              className="w-36 h-10 bg-card text-text-primary"
              preserveAspectRatio="xMidYMid meet"
            >
              {barcode.bars.map((bar) => (
                <rect key={`${bar.x}-${bar.width}`} x={bar.x} y={2} width={bar.width} height={34} fill="currentColor" />
              ))}
            </svg>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover text-xs font-semibold py-2 px-3 cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <Printer size={16} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('print_asset_tag')}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 justify-end">
            {onEditAsset && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditAsset(asset);
                }}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-card text-text-primary hover:bg-surface-hover text-xs px-3.5 py-2 font-semibold cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <Pencil size={15} strokeWidth={2} aria-hidden="true" />
                <span>{tUi('action_edit')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover text-xs px-3.5 py-2 font-medium cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {tUi('close')}
            </button>
            {asset.status === 'active' && onScheduleMaintenance && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onScheduleMaintenance(asset);
                }}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-warning bg-warning-bg text-warning-text shadow-card cursor-pointer motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <Wrench size={16} strokeWidth={2} aria-hidden="true" />
                <span>{tUi('send_to_maintenance')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManagerAssetsRegisterDetailsModal;
