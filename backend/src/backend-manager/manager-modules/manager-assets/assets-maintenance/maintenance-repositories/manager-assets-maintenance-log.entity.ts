// RESPONSIBILITY: TENANT_DB entity for asset service & repair maintenance logs (Rule 39A).
// FLOW: ManagerAssetsMaintenanceRepository -> ManagerAssetsMaintenanceLogEntity -> PostgreSQL (manager_asset_maintenance_logs).
import { Check, Column, Entity, Index } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

export enum ManagerAssetMaintenanceStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

/**
 * TENANT_DB schema for branch equipment maintenance tickets & repair expenses.
 */
@Entity('manager_asset_maintenance_logs')
@Index('IDX_mgr_ast_mnt_gym_br_st', ['libraryId', 'branchId', 'status'])
@Index('IDX_mgr_ast_mnt_asset', ['libraryId', 'assetId'])
@Check('CHK_mgr_ast_mnt_cost_nn', 'cost_minor >= 0')
export class ManagerAssetsMaintenanceLogEntity extends BaseBranchScopedEntity {

  @Column({ name: 'asset_id', type: 'uuid', comment: 'Serviced physical asset FK (admin_assets.id).' })
  declare assetId: string;


  @Column({ name: 'expense_id', type: 'uuid', nullable: true, comment: 'Optional linked expense entry (admin_expenses.id).' })
  declare expenseId: string | null;


  @Column({ name: 'issue', type: 'varchar', length: 255, comment: 'Reported issue or preventative service description.' })
  declare issue: string;

  @Column({ name: 'reported_date', type: 'date', comment: 'YYYY-MM-DD date issue was reported (Rule 71).' })
  declare reportedDate: string;

  @Column({ name: 'scheduled_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD scheduled technician visit date (Rule 71).' })
  declare scheduledDate: string | null;

  @Column({ name: 'completed_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD completion date (Rule 71).' })
  declare completedDate: string | null;

  @Column({ name: 'vendor_name', type: 'varchar', length: 160, nullable: true, comment: 'Service vendor or technician name.' })
  declare vendorName: string | null;

  @Column({ name: 'cost_minor', type: 'bigint', default: '0', comment: 'Maintenance cost in minor units (Rule 109).' })
  declare costMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'status', type: 'enum', enum: ManagerAssetMaintenanceStatus, default: ManagerAssetMaintenanceStatus.PENDING, comment: 'Repair progress state.' })
  declare status: ManagerAssetMaintenanceStatus;
}
