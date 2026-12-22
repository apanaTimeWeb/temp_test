// RESPONSIBILITY: Accessible empty-state presentation for manager assets_maintenance.
import type { ManagerAssetsMaintenanceEmptyStateProps } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceComponentTypes';
import { Wrench } from 'lucide-react';

export default function ManagerAssetsMaintenanceEmptyState({ title }: ManagerAssetsMaintenanceEmptyStateProps) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-8 text-center"
      role="status"
      aria-live="polite"
      data-testid="manager_assets_maintenance-empty-state"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-highlight text-text-secondary">
        <Wrench size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold text-text-primary">{title}</p>
    </div>
  );
}
