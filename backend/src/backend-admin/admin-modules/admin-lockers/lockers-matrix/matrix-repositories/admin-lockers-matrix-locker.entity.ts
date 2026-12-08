// RESPONSIBILITY: TENANT_DB entity for physical lockers inside a branch.
// FLOW: AdminLockersMatrixRepository -> AdminLockersMatrixLockerEntity -> PostgreSQL (admin_lockers).
import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminStaffDirectoryStaffEntity } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-staff.entity.js';
import { AdminMembersDirectoryMemberEntity } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';

export enum AdminLockerStatus {
  FREE = 'FREE',
  OCCUPIED = 'OCCUPIED',
  MAINTENANCE = 'MAINTENANCE',
  EXPIRED = 'EXPIRED',
  UNKNOWN = 'UNKNOWN',
}

/**
 * TENANT_DB schema for physical lockers inside a branch.
 */
@Entity('admin_lockers')
@Unique('UQ_adm_lockers_gym_branch_code', ['gymId', 'branchId', 'lockerCode'])
@Index('IDX_adm_lockers_gym_branch_status', ['gymId', 'branchId', 'status'])
export class AdminLockersMatrixLockerEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_lockers_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;
  @Column({ name: 'locker_code', type: 'varchar', length: 32, comment: 'Human-readable locker number (e.g., L-01).' })
  declare lockerCode: string;

  @Column({ name: 'status', type: 'enum', enum: AdminLockerStatus, default: AdminLockerStatus.FREE, comment: 'Locker availability status.' })
  declare status: AdminLockerStatus;

  @Column({ name: 'allotted_by_staff_id', type: 'uuid', nullable: true, comment: 'Staff user ID who allotted the locker.' })
  declare allottedByStaffId: string | null;

  @ManyToOne(() => AdminStaffDirectoryStaffEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'allotted_by_staff_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_lockers_staff_id' })
  declare allottedByStaff?: AdminStaffDirectoryStaffEntity | null;

  @Column({ name: 'allotted_by_manager', type: 'varchar', length: 120, nullable: true, comment: 'Manager name snapshot who allotted the locker.' })
  declare allottedByManager: string | null;

  @Column({ name: 'allotted_member_id', type: 'uuid', nullable: true, comment: 'Currently allotted member ID (from admin_members).' })
  declare allottedMemberId: string | null;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'allotted_member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_lockers_member_id' })
  declare allottedMember?: AdminMembersDirectoryMemberEntity | null;

  @Column({ name: 'allotted_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD allotment date (Rule 71).' })
  declare allottedDate: string | null;

  @Column({ name: 'expiry_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD locker expiry date (Rule 71).' })
  declare expiryDate: string | null;

  @Column({ name: 'key_number', type: 'varchar', length: 32, nullable: true, comment: 'Physical key tag identifier (e.g., KEY-A01).' })
  declare keyNumber: string | null;

  @Column({ name: 'seat_number', type: 'varchar', length: 32, nullable: true, comment: 'Paired seat code snapshot (e.g., S-01).' })
  declare seatNumber: string | null;

  @Column({ name: 'lost_key_reported', type: 'boolean', default: false, comment: 'Whether lost key incident has been reported.' })
  declare lostKeyReported: boolean;

  @Column({ name: 'lost_key_fine_minor', type: 'bigint', default: '0', comment: 'Lost key replacement fine in minor units (Rule 109).' })
  declare lostKeyFineMinor: string;
}
