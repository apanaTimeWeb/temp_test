// RESPONSIBILITY: TENANT_DB entity for library study shifts (Morning, Afternoon, Evening, Night, Full Day).
// FLOW: AdminShiftsManagementRepository -> AdminShiftsManagementShiftEntity -> PostgreSQL (admin_shifts).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';

/**
 * TENANT_DB schema for branch shifts and slot capacities.
 */
@Entity('admin_shifts')
@Unique('UQ_adm_shifts_gym_branch_name', ['gymId', 'branchId', 'name'])
@Index('IDX_adm_shifts_gym_branch_active', ['gymId', 'branchId', 'active'])
@Check('CHK_adm_shifts_cap_nonneg', 'capacity >= 0')
@Check('CHK_adm_shifts_price_nonneg', 'monthly_price_minor >= 0')
export class AdminShiftsManagementShiftEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_shifts_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;
  @Column({ name: 'name', type: 'varchar', length: 80, comment: 'Shift display name (e.g., Morning, Full Day).' })
  declare name: string;

  @Column({ name: 'start_time', type: 'varchar', length: 16, comment: '24h start time HH:mm.' })
  declare startTime: string;

  @Column({ name: 'end_time', type: 'varchar', length: 16, comment: '24h end time HH:mm.' })
  declare endTime: string;

  @Column({ name: 'capacity', type: 'integer', default: 0, comment: 'Maximum seat slots available in this shift.' })
  declare capacity: number;

  @Column({ name: 'monthly_price_minor', type: 'bigint', default: '0', comment: 'Shift monthly rate in minor units (Rule 109).' })
  declare monthlyPriceMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code (Rule 109).' })
  declare currency: string;

  @Column({ name: 'active', type: 'boolean', default: true, comment: 'Whether shift is active for new allocations.' })
  declare active: boolean;
}
