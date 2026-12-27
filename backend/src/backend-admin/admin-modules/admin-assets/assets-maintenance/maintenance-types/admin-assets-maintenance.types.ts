// RESPONSIBILITY: Internal SQL row and filter types for admin assets maintenance viewer.
// FLOW: mappers | repositories | services -> admin-assets-maintenance.types.ts

import type {
  AdminMaintenancePriority,
  AdminMaintenanceStatus,
  AdminMaintenanceType,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-domain/admin-assets-maintenance.domain.js';

export interface AdminAssetMaintenanceSqlRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly asset_id: string;
  readonly asset_code?: string | null;
  readonly asset_name?: string | null;
  readonly expense_id: string | null;
  readonly issue: string;
  readonly reported_date: Date | string;
  readonly scheduled_date: Date | string | null;
  readonly completed_date: Date | string | null;
  readonly vendor_name: string | null;
  readonly cost_minor: string | number;
  readonly currency: string;
  readonly status: string;
  readonly priority: string | null;
  readonly maintenance_type: string | null;
  readonly auto_post_to_expenses: boolean | null;
  readonly expense_payment_source: string | null;
  readonly revision: number;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

export interface AdminAssetMaintenanceKpisSqlRow {
  readonly total_logs?: number | string;
  readonly pending_count?: number | string;
  readonly in_progress_count?: number | string;
  readonly completed_count?: number | string;
  readonly completed_cost_minor?: string | null;
  readonly currency?: string | null;
}

export interface AdminAssetMaintenanceListFilter {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly status?: AdminMaintenanceStatus;
  readonly priority?: AdminMaintenancePriority;
  readonly maintenanceType?: AdminMaintenanceType;
  readonly search?: string;
  readonly page: number;
  readonly limit: number;
}
