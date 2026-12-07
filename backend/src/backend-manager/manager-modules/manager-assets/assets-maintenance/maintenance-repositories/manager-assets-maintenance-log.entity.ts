// RESPONSIBILITY: TENANT_DB entity for asset service & repair maintenance logs (Rule 39A).
// FLOW: ManagerAssetsMaintenanceRepository -> ManagerAssetsMaintenanceLogEntity -> PostgreSQL (manager_asset_maintenance_logs).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminAssetsRegisterAssetEntity } from '../../../../../backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register-asset.entity.js';
import { AdminAccountingExpensesExpenseEntity } from '../../../../../backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-expense.entity.js';

export enum ManagerAssetMaintenanceStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

/**
 * TENANT_DB schema for branch equipment maintenance tickets & repair expenses.
 */
@Entity('manager_asset_maintenance_logs')
@Index('IDX_mgr_ast_mnt_gym_br_st', ['gymId', 'branchId', 'status'])
@Index('IDX_mgr_ast_mnt_asset', ['gymId', 'assetId'])
@Check('CHK_mgr_ast_mnt_cost_nn', 'cost_minor >= 0')
export class ManagerAssetsMaintenanceLogEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_ast_mnt_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'asset_id', type: 'uuid', comment: 'Serviced physical asset FK (admin_assets.id).' })
  declare assetId: string;

  @ManyToOne(() => AdminAssetsRegisterAssetEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'asset_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_ast_mnt_asset_id' })
  declare asset?: AdminAssetsRegisterAssetEntity;

  @Column({ name: 'expense_id', type: 'uuid', nullable: true, comment: 'Optional linked expense entry (admin_expenses.id).' })
  declare expenseId: string | null;

  @ManyToOne(() => AdminAccountingExpensesExpenseEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'expense_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_ast_mnt_expense_id' })
  declare expense?: AdminAccountingExpensesExpenseEntity | null;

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
