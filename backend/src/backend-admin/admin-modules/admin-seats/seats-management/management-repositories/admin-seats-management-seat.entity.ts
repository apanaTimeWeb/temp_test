// RESPONSIBILITY: TENANT_DB entity for physical study seats and shift association.
// FLOW: repositories -> AdminSeatsManagementSeatEntity -> table admin_seats

import { Column, Entity, Index } from 'typeorm';

import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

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
@Index('UQ_adm_seats_gym_branch_code_active', ['libraryId', 'branchId', 'seatCode'], {
  unique: true,
  where: 'deleted_at IS NULL',
})
@Index('IDX_adm_seats_gym_branch_status', ['libraryId', 'branchId', 'status'])
export class AdminSeatsManagementSeatEntity extends BaseBranchScopedEntity {
  @Column({ name: 'seat_code', type: 'varchar', length: 32, comment: 'Human-readable seat identifier (e.g., S-01).' })
  declare seatCode: string;

  @Column({ name: 'zone_label', type: 'varchar', length: 64, nullable: true, comment: 'Floor/zone grouping label.' })
  declare zoneLabel: string | null;

  @Column({ name: 'shift_id', type: 'uuid', nullable: true, comment: 'Optional default shift reference.' })
  declare shiftId: string | null;


  @Column({ name: 'status', type: 'enum', enum: AdminSeatStatus, default: AdminSeatStatus.FREE, comment: 'Current seat occupancy status.' })
  declare status: AdminSeatStatus;

  @Column({ name: 'maintenance_note', type: 'varchar', length: 255, nullable: true, comment: 'Optional maintenance reason.' })
  declare maintenanceNote: string | null;

  @Column({ name: 'last_maintenance_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD last maintenance date (Rule 71).' })
  declare lastMaintenanceDate: string | null;
}
