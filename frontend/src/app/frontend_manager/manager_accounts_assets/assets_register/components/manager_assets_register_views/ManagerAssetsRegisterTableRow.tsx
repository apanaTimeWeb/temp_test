'use client';
// RESPONSIBILITY: Single desktop table row for assets_register with localized actions and 44px touch targets.

import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { displayValue } from '@/lib/display_value';
import { Archive, Calendar, CheckCircle2, Eye, MapPin, Pencil, Trash2, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAssetsRegisterTableRowProps {
  asset: ManagerAssetsRegisterAsset;
  formatCurrency: (val: number) => string;
  categoryLabel: (category: string) => string;
  statusLabel: (status: ManagerAssetsRegisterAsset['status']) => string;
  onViewDetails?: (asset: ManagerAssetsRegisterAsset) => void;
  onEditAsset?: (asset: ManagerAssetsRegisterAsset) => void;
  onToggleStatus?: (asset: ManagerAssetsRegisterAsset) => void;
  onDeleteAsset?: (id: number) => void;
  isBusy?: boolean;
}

export function ManagerAssetsRegisterTableRow({
  asset: a,
  formatCurrency,
  categoryLabel,
  statusLabel,
  onViewDetails,
  onEditAsset,
  onToggleStatus,
  onDeleteAsset,
  isBusy = false,
}: ManagerAssetsRegisterTableRowProps) {
  const tUi = useTranslations('manager.manager_assets_register.ui');

  const categoryColor =
    a.category === 'AC_HVAC' || a.category === 'WATER_PURIFIER' || a.category === 'Appliance'
      ? 'bg-info-bg text-info-text border-info'
      : a.category === 'ELECTRONICS' || a.category === 'NETWORK_HARDWARE' || a.category === 'Electronics'
        ? 'bg-primary-subtle text-primary-text border-primary'
        : a.category === 'FURNITURE' || a.category === 'INVERTER_POWER' || a.category === 'Furniture'
          ? 'bg-warning-bg text-warning-text border-warning'
          : 'bg-success-bg text-success-text border-success';

  return (
    <tr
      className={`hover:bg-surface-hover motion-safe:transition-colors group h-14 ${
        a.status === 'disposed' ? 'opacity-65' : ''
      }`}
    >
      <td className="py-3 px-4">
        <div className="flex flex-col">
          <span className="font-semibold text-text-primary text-xs">{displayValue(a.name)}</span>
          <span className="text-xs text-text-secondary font-mono">
            {displayValue(a.assetCode)}
          </span>
        </div>
      </td>

      <td className="py-3 px-4">
        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${categoryColor}`}>
          {categoryLabel(a.category)}
        </span>
      </td>

      <td className="py-3 px-4 text-xs text-text-secondary whitespace-nowrap">
        <div className="flex items-center gap-1.5">
          <Calendar size={13} strokeWidth={2} className="text-text-secondary shrink-0" aria-hidden="true" />
          <span>{displayValue(a.purchaseDate)}</span>
        </div>
      </td>

      <td className="py-3 px-4 text-right font-semibold text-xs text-success-text font-mono whitespace-nowrap">
        {formatCurrency(a.purchaseValue)}
      </td>

      <td className="py-3 px-4 text-xs text-text-secondary">
        <div className="flex items-center gap-1.5">
          <MapPin size={13} strokeWidth={2} className="text-text-secondary shrink-0" aria-hidden="true" />
          <span className="truncate max-w-[160px]" title={a.location}>
            {displayValue(a.location)}
          </span>
        </div>
      </td>

      <td className="py-3 px-4 whitespace-nowrap">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
            a.status === 'active'
              ? 'bg-success-bg text-success-text border border-success'
              : a.status === 'maintenance'
                ? 'bg-warning-bg text-warning-text border border-warning'
                : 'bg-surface-highlight text-text-secondary border border-border'
          }`}
        >
          {a.status === 'active' ? (
            <CheckCircle2 size={13} strokeWidth={2} aria-hidden="true" />
          ) : a.status === 'maintenance' ? (
            <Wrench size={13} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Archive size={13} strokeWidth={2} aria-hidden="true" />
          )}
          <span>{statusLabel(a.status)}</span>
        </span>
      </td>

      <td className="py-3 px-4 text-right whitespace-nowrap">
        <div className="inline-flex items-center justify-end gap-1.5">
          {onViewDetails && (
            <button
              type="button"
              onClick={() => onViewDetails(a)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-info-text hover:bg-info-bg motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              aria-label={tUi('view_details_aria', { name: a.name })}
            >
              <Eye size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
          {onToggleStatus && a.status !== 'disposed' && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onToggleStatus(a)}
              className={`inline-flex min-h-11 items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-card motion-safe:transition-all cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                a.status === 'active'
                  ? 'bg-warning-bg text-warning-text border border-warning'
                  : 'bg-success-bg text-success-text border border-success'
              }`}
              aria-label={
                a.status === 'active'
                  ? tUi('action_service_aria', { name: a.name })
                  : tUi('action_restore_aria', { name: a.name })
              }
            >
              {a.status === 'active' ? (
                <>
                  <Wrench size={14} strokeWidth={2} aria-hidden="true" />
                  <span>{tUi('action_service')}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />
                  <span>{tUi('action_restore')}</span>
                </>
              )}
            </button>
          )}
          {onEditAsset && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onEditAsset(a)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              aria-label={tUi('edit_aria', { name: a.name })}
            >
              <Pencil size={15} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
          {onDeleteAsset && (
            <button
              type="button"
              disabled={isBusy || a.status !== 'disposed'}
              title={a.status !== 'disposed' ? tUi('delete_requires_disposed') : undefined}
              onClick={() => onDeleteAsset(a.id)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-danger-text hover:bg-danger-bg motion-safe:transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              aria-label={tUi('delete_aria', { name: a.name })}
            >
              <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
