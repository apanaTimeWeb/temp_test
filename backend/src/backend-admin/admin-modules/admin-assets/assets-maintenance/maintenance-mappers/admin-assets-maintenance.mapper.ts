// RESPONSIBILITY: Pure mappers and normalizers between manager_asset_maintenance_logs rows and domain models.
// FLOW: repository -> admin-assets-maintenance.mapper.ts -> domain model

import { ADMIN_ASSETS_MAINTENANCE_DEFAULT_CURRENCY } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-constants/admin-assets-maintenance.constants.js';

import type {
  AdminAssetMaintenanceKpisDomain,
  AdminAssetMaintenanceLogDomain,
  AdminMaintenanceExpenseSource,
  AdminMaintenancePriority,
  AdminMaintenanceStatus,
  AdminMaintenanceType,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-domain/admin-assets-maintenance.domain.js';
import type {
  AdminAssetMaintenanceKpisSqlRow,
  AdminAssetMaintenanceSqlRow,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-types/admin-assets-maintenance.types.js';

function formatPgDate(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, '0')}-${String(value.getUTCDate()).padStart(2, '0')}`;
  }
  return String(value).slice(0, 10);
}

function formatPgTimestamp(value: Date | string): string {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : value.toISOString();
  }
  return String(value);
}

export function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

function normalizeStatus(status: string): AdminMaintenanceStatus {
  if (status === 'OPEN' || status === 'IN_PROGRESS' || status === 'COMPLETED' || status === 'PENDING') {
    return status;
  }
  return 'PENDING';
}

function normalizePriority(priority: string | null | undefined): AdminMaintenancePriority {
  if (priority === 'URGENT' || priority === 'EMERGENCY' || priority === 'ROUTINE') {
    return priority;
  }
  return 'ROUTINE';
}

function normalizeMaintenanceType(value: string | null | undefined): AdminMaintenanceType {
  if (value === 'BREAKDOWN' || value === 'INSPECTION' || value === 'PREVENTIVE') {
    return value;
  }
  return 'PREVENTIVE';
}

function normalizeExpenseSource(value: string | null | undefined): AdminMaintenanceExpenseSource | null {
  if (value === 'PETTY_CASH' || value === 'BANK_DIRECT') {
    return value;
  }
  return null;
}

export function mapMaintenanceRowToDomain(row: AdminAssetMaintenanceSqlRow): AdminAssetMaintenanceLogDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    branchName: row.branch_name?.trim() ? row.branch_name.trim() : null,
    assetId: row.asset_id,
    assetCode: row.asset_code?.trim() ? row.asset_code.trim() : null,
    assetName: row.asset_name?.trim() ? row.asset_name.trim() : null,
    expenseId: row.expense_id ?? null,
    issue: row.issue,
    reportedDate: formatPgDate(row.reported_date) ?? '',
    scheduledDate: formatPgDate(row.scheduled_date),
    completedDate: formatPgDate(row.completed_date),
    vendorName: row.vendor_name ?? null,
    costMinor: String(row.cost_minor ?? '0'),
    currency: row.currency?.trim() || ADMIN_ASSETS_MAINTENANCE_DEFAULT_CURRENCY,
    status: normalizeStatus(row.status),
    priority: normalizePriority(row.priority),
    maintenanceType: normalizeMaintenanceType(row.maintenance_type),
    autoPostToExpenses: Boolean(row.auto_post_to_expenses),
    expensePaymentSource: normalizeExpenseSource(row.expense_payment_source),
    revision: Number(row.revision ?? 0),
    createdAt: formatPgTimestamp(row.created_at),
    updatedAt: formatPgTimestamp(row.updated_at),
  };
}

export function mapMaintenanceKpisRowToDomain(
  row: AdminAssetMaintenanceKpisSqlRow | undefined,
): AdminAssetMaintenanceKpisDomain {
  return {
    totalLogs: Number(row?.total_logs ?? 0),
    pendingCount: Number(row?.pending_count ?? 0),
    inProgressCount: Number(row?.in_progress_count ?? 0),
    completedCount: Number(row?.completed_count ?? 0),
    completedCostMinor: String(row?.completed_cost_minor ?? '0'),
    currency: row?.currency?.trim() || ADMIN_ASSETS_MAINTENANCE_DEFAULT_CURRENCY,
  };
}
