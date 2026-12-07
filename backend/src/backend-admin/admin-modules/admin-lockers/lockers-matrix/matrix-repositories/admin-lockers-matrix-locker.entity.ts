// RESPONSIBILITY: TENANT_DB entity for physical lockers inside a branch.
// FLOW: AdminLockersMatrixRepository -> AdminLockersMatrixLockerEntity -> PostgreSQL (admin_lockers).
import { Column, Entity, Index, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';

export enum AdminLockerStatus {
  FREE = 'FREE',
  OCCUPIED = 'OCCUPIED',
  MAINTENANCE = 'MAINTENANCE',
}

/**
 * TENANT_DB schema for physical lockers inside a branch.
 */
@Entity('admin_lockers')
@Unique('UQ_adm_lockers_gym_branch_code', ['gymId', 'branchId', 'lockerCode'])
@Index('IDX_adm_lockers_gym_branch_status', ['gymId', 'branchId', 'status'])
export class AdminLockersMatrixLockerEntity extends BaseBranchScopedEntity {
  @Column({ name: 'locker_code', type: 'varchar', length: 32, comment: 'Human-readable locker number (e.g., L-01).' })
  declare lockerCode: string;

  @Column({ name: 'status', type: 'enum', enum: AdminLockerStatus, default: AdminLockerStatus.FREE, comment: 'Locker availability status.' })
  declare status: AdminLockerStatus;

  @Column({ name: 'allotted_by_staff_id', type: 'uuid', nullable: true, comment: 'Staff user ID who allotted the locker.' })
  declare allottedByStaffId: string | null;

  @Column({ name: 'allotted_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD allotment date (Rule 71).' })
  declare allottedDate: string | null;

  @Column({ name: 'expiry_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD locker expiry date (Rule 71).' })
  declare expiryDate: string | null;
}
