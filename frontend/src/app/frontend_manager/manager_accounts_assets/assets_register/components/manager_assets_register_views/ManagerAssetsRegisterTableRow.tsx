'use client';

import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { Archive, Calendar, CheckCircle2, Eye, MapPin, Trash2, Wrench } from 'lucide-react';

interface ManagerAssetsRegisterTableRowProps {
  asset: ManagerAssetsRegisterAsset;
  formatCurrency: (val: number) => string;
  categoryLabel: (category: string) => string;
  statusLabel: (status: ManagerAssetsRegisterAsset['status']) => string;
  onViewDetails?: (asset: ManagerAssetsRegisterAsset) => void;
  onToggleStatus?: (asset: ManagerAssetsRegisterAsset) => void;
  onDeleteAsset?: (id: number) => void;
}

export function ManagerAssetsRegisterTableRow({
  asset: a,
  formatCurrency,
  categoryLabel,
  statusLabel,
  onViewDetails,
  onToggleStatus,
  onDeleteAsset,
}: ManagerAssetsRegisterTableRowProps) {
  const categoryColor =
    a.category === 'Appliance'
      ? 'bg-info-bg text-info-text border-info'
      : a.category === 'Electronics'
      ? 'bg-primary-soft text-primary-text border-primary'
      : a.category === 'Furniture'
      ? 'bg-warning-bg text-warning-text border-warning'
      : 'bg-success-bg text-success-text border-success';

  return (
    <tr className={`hover:bg-surface-hover motion-safe:transition-colors group h-14 ${a.status === 'disposed' ? 'opacity-65' : ''}`}>
      <td className="py-3 px-4">
        <div className="flex flex-col">
          <span className="font-semibold text-text-primary text-xs">{a.name}</span>
          <span className="text-micro text-text-secondary font-mono">ID: #{String(a.id).slice(-4)}</span>
        </div>
      </td>

      <td className="py-3 px-4">
        <span className={`inline-flex items-center px-2 py-0.5 rounded text-micro font-semibold border ${categoryColor}`}>
          {categoryLabel(a.category)}
        </span>
      </td>

      <td className="py-3 px-4 text-xs text-text-secondary whitespace-nowrap">
        <div className="flex items-center gap-1.5"><Calendar size={12} className="text-text-secondary shrink-0" /><span>{a.purchaseDate}</span></div>
      </td>

      <td className="py-3 px-4 text-right font-semibold text-xs text-success-text font-mono whitespace-nowrap">
        {formatCurrency(a.purchaseValue)}
      </td>

      <td className="py-3 px-4 text-xs text-text-secondary">
        <div className="flex items-center gap-1.5">
          <MapPin size={12} className="text-text-secondary shrink-0" />
          <span className="truncate max-w-[140px]" title={a.location}>{a.location}</span>
        </div>
      </td>

      <td className="py-3 px-4 whitespace-nowrap">
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${a.status === 'active' ? 'bg-success-bg text-success-text border border-success' : a.status === 'maintenance' ? 'bg-warning-bg text-warning-text border border-warning' : 'bg-surface-highlight text-text-secondary border border-border'}`}>
          {a.status === 'active' ? <><CheckCircle2 size={12} aria-hidden="true" /><span>{statusLabel(a.status)}</span></> : a.status === 'maintenance' ? <><Wrench size={12} aria-hidden="true" /><span>{statusLabel(a.status)}</span></> : <><Archive size={12} aria-hidden="true" /><span>{statusLabel(a.status)}</span></>}
        </span>
      </td>

      <td className="py-3 px-4 text-right whitespace-nowrap">
        <div className="inline-flex items-center justify-end gap-1.5">
          {onViewDetails && (
            <button type="button" onClick={() => onViewDetails(a)} className="p-1.5 rounded-lg text-info-text hover:text-info-text hover:bg-info-bg motion-safe:transition-colors cursor-pointer" title="View Asset Details" aria-label={`View details for ${a.name}`}>
              <Eye size={15} />
            </button>
          )}
          {onToggleStatus && a.status !== 'disposed' && (
            <button
              type="button"
              onClick={() => onToggleStatus(a)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold shadow-xs motion-safe:transition-all cursor-pointer ${a.status === 'active' ? 'bg-warning-bg hover:bg-warning-bg text-warning-text border border-warning' : 'bg-success-bg hover:bg-success-bg text-success-text border border-success'}`}
              title={a.status === 'active' ? 'Send asset for maintenance' : 'Mark asset as active & operational'}
            >
              {a.status === 'active' ? <><Wrench size={12} /><span>Service</span></> : <><CheckCircle2 size={12} /><span>Restore</span></>}
            </button>
          )}
          {onDeleteAsset && (
            <button type="button" onClick={() => onDeleteAsset(a.id)} className="p-1.5 rounded-lg text-danger-text hover:text-danger-text hover:bg-danger-bg motion-safe:transition-colors cursor-pointer" title="Remove asset" aria-label={`Delete ${a.name}`}>
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
