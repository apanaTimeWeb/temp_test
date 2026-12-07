// RESPONSIBILITY: TENANT_DB entity for physical study seats and shift association.
// FLOW: AdminSeatsManagementRepository -> AdminSeatsManagementSeatEntity -> PostgreSQL (admin_seats).
import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminShiftsManagementShiftEntity } from '../../../admin-shifts/shifts-management/management-repositories/admin-shifts-management-shift.entity.js';

export enum AdminSeatStatus {
  FREE = 'FREE',
  OCCUPIED = 'OCCUPIED',
  EXPIRING = 'EXPIRING',
  MAINTENANCE = 'MAINTENANCE',
  BROKEN = 'BROKEN',
}

/**
 * TENANT_DB schema for individual study seats inside a branch.
 */
@Entity('admin_seats')
@Unique('UQ_adm_seats_gym_branch_code', ['gymId', 'branchId', 'seatCode'])
@Index('IDX_adm_seats_gym_branch_status', ['gymId', 'branchId', 'status'])
export class AdminSeatsManagementSeatEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_seats_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;
  @Column({ name: 'seat_code', type: 'varchar', length: 32, comment: 'Human-readable seat identifier (e.g., S-01).' })
  declare seatCode: string;

  @Column({ name: 'zone_label', type: 'varchar', length: 64, nullable: true, comment: 'Floor/zone grouping label.' })
  declare zoneLabel: string | null;

  @Column({ name: 'shift_id', type: 'uuid', nullable: true, comment: 'Optional default shift reference.' })
  declare shiftId: string | null;

  @ManyToOne(() => AdminShiftsManagementShiftEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'shift_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_seats_shift_id' })
  declare shift?: AdminShiftsManagementShiftEntity | null;

  @Column({ name: 'status', type: 'enum', enum: AdminSeatStatus, default: AdminSeatStatus.FREE, comment: 'Current seat occupancy status.' })
  declare status: AdminSeatStatus;

  @Column({ name: 'maintenance_note', type: 'varchar', length: 255, nullable: true, comment: 'Optional maintenance reason.' })
  declare maintenanceNote: string | null;

  @Column({ name: 'last_maintenance_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD last maintenance date (Rule 71).' })
  declare lastMaintenanceDate: string | null;
}
