'use client';
// RESPONSIBILITY: Priority and maintenance-type option selector pills for new work orders.
import '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceStyles.css';
import type { ManagerAssetsMaintenanceOrderFormData } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/schemas/ManagerAssetsMaintenanceSchema';
import type { MaintenancePriority, MaintenanceType } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import { AlertTriangle, CheckCircle2, ClipboardList, Clock, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { UseFormSetValue } from 'react-hook-form';

export type PriorityOption = MaintenancePriority;
export type TypeOption = MaintenanceType;

const PRIORITY_DEFS = [
  { id: 'routine' as const, labelKey: 'priority_routine', subKey: 'priority_routine_sub', activeClass: 'mm-pill-routine-active', icon: CheckCircle2 },
  { id: 'urgent' as const, labelKey: 'priority_urgent', subKey: 'priority_urgent_sub', activeClass: 'mm-pill-urgent-active', icon: Clock },
  { id: 'emergency' as const, labelKey: 'priority_emergency', subKey: 'priority_emergency_sub', activeClass: 'mm-pill-emergency-active', icon: AlertTriangle },
] as const;

const TYPE_DEFS = [
  { id: 'preventive' as const, labelKey: 'type_preventive', subKey: 'type_preventive_sub', activeClass: 'mm-pill-preventive-active' },
  { id: 'breakdown' as const, labelKey: 'type_breakdown', subKey: 'type_breakdown_sub', activeClass: 'mm-pill-breakdown-active' },
  { id: 'inspection' as const, labelKey: 'type_inspection', subKey: 'type_inspection_sub', activeClass: 'mm-pill-inspection-active' },
] as const;

interface Props {
  selectedPriority: PriorityOption;
  setSelectedPriority: (val: PriorityOption) => void;
  selectedType: TypeOption;
  setSelectedType: (val: TypeOption) => void;
  setValue: UseFormSetValue<ManagerAssetsMaintenanceOrderFormData>;
}

export function ManagerAssetsMaintenanceOptionSelectors({
  selectedPriority, setSelectedPriority, selectedType, setSelectedType, setValue,
}: Props) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');

  return (
    <>
      <div>
        <span className="text-xs font-semibold text-text-secondary flex items-center gap-1.5 mb-2">
          <ShieldAlert size={18} strokeWidth={2} className="text-warning-text" aria-hidden="true" />
          {tUi('ticket_priority_label')}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="group" aria-label={tUi('ticket_priority_label')}>
          {PRIORITY_DEFS.map((p) => {
            const Icon = p.icon;
            const isSelected = selectedPriority === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => { setSelectedPriority(p.id); setValue('priority', p.id, { shouldDirty: true }); }}
                className={`flex min-h-11 flex-col items-center justify-center p-2.5 rounded-xl border text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isSelected ? `${p.activeClass} font-bold` : 'border-border bg-surface-highlight hover:bg-surface-hover text-text-secondary hover:text-text-primary'
                }`}
              >
                <Icon size={18} strokeWidth={2} className="mb-1 shrink-0" aria-hidden="true" />
                <span className="text-xs font-bold leading-tight">{tUi(p.labelKey)}</span>
                <span className="text-xs mt-0.5">{tUi(p.subKey)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className="text-xs font-semibold text-text-secondary flex items-center gap-1.5 mb-2">
          <ClipboardList size={18} strokeWidth={2} className="text-info-text" aria-hidden="true" />
          {tUi('maintenance_type_label')}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="group" aria-label={tUi('maintenance_type_label')}>
          {TYPE_DEFS.map((t) => {
            const isSelected = selectedType === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => { setSelectedType(t.id); setValue('maintenanceType', t.id, { shouldDirty: true }); }}
                className={`flex min-h-11 flex-col items-center justify-center p-2.5 rounded-xl border text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isSelected ? `${t.activeClass} font-bold` : 'border-border bg-surface-highlight hover:bg-surface-hover text-text-secondary hover:text-text-primary'
                }`}
              >
                <span className="text-xs font-bold leading-tight">{tUi(t.labelKey)}</span>
                <span className="text-xs mt-0.5">{tUi(t.subKey)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
