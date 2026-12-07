// RESPONSIBILITY: TENANT_DB entity for historical seat & locker allocation records (Rule 39A).
// FLOW: ManagerSeatsHistoryRepository -> ManagerSeatsHistoryRecordEntity -> PostgreSQL (manager_seat_allocation_history).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminSeatsManagementSeatEntity } from '../../../../../backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-seat.entity.js';
import { AdminShiftsManagementShiftEntity } from '../../../../../backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-shift.entity.js';
import { AdminMembersDirectoryMemberEntity } from '../../../../../backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';
import { AdminLockersMatrixLockerEntity } from '../../../../../backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-locker.entity.js';

export enum ManagerSeatAllocationStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  RELEASED = 'RELEASED',
}

/**
 * TENANT_DB schema for historical seat occupancy & swap audit logs.
 */
@Entity('manager_seat_allocation_history')
@Index('IDX_mgr_seat_hist_gym_br_seat', ['gymId', 'branchId', 'seatId'])
@Index('IDX_mgr_seat_hist_member', ['gymId', 'memberId'])
@Check('CHK_mgr_seat_hist_dur_nonneg', 'duration_days >= 0')
export class ManagerSeatsHistoryRecordEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_seat_hist_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'seat_id', type: 'uuid', comment: 'Allocated physical seat FK (admin_seats.id).' })
  declare seatId: string;

  @ManyToOne(() => AdminSeatsManagementSeatEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'seat_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_seat_hist_seat_id' })
  declare seat?: AdminSeatsManagementSeatEntity;

  @Column({ name: 'member_id', type: 'uuid', comment: 'Occupying member FK (admin_members.id).' })
  declare memberId: string;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_seat_hist_member_id' })
  declare member?: AdminMembersDirectoryMemberEntity;

  @Column({ name: 'shift_id', type: 'uuid', nullable: true, comment: 'Assigned shift FK (admin_shifts.id).' })
  declare shiftId: string | null;

  @ManyToOne(() => AdminShiftsManagementShiftEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'shift_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_seat_hist_shift_id' })
  declare shift?: AdminShiftsManagementShiftEntity | null;

  @Column({ name: 'locker_id', type: 'uuid', nullable: true, comment: 'Optional paired locker FK (admin_lockers.id).' })
  declare lockerId: string | null;

  @ManyToOne(() => AdminLockersMatrixLockerEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'locker_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_seat_hist_locker_id' })
  declare locker?: AdminLockersMatrixLockerEntity | null;

  @Column({ name: 'custom_slots', type: 'varchar', length: 80, nullable: true, comment: 'Custom slot timing string (e.g., 06:00-12:00).' })
  declare customSlots: string | null;

  @Column({ name: 'occupied_from', type: 'date', comment: 'YYYY-MM-DD occupancy start date (Rule 71).' })
  declare occupiedFrom: string;

  @Column({ name: 'occupied_till', type: 'date', nullable: true, comment: 'YYYY-MM-DD occupancy end date (Rule 71).' })
  declare occupiedTill: string | null;

  @Column({ name: 'duration_days', type: 'integer', default: 0, comment: 'Total occupancy duration in days.' })
  declare durationDays: number;

  @Column({ name: 'reason', type: 'varchar', length: 120, default: 'Admission', comment: 'Allocation/release reason (Admission, Seat Swap, Expiry).' })
  declare reason: string;

  @Column({ name: 'status', type: 'enum', enum: ManagerSeatAllocationStatus, default: ManagerSeatAllocationStatus.ACTIVE, comment: 'Allocation lifecycle status.' })
  declare status: ManagerSeatAllocationStatus;
}
