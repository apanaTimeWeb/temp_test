// RESPONSIBILITY: TENANT_DB entity for daily member attendance, QR check-in, overstays & absentee tracking (Rule 39A).
// FLOW: ManagerAttendanceDailyRepository -> ManagerAttendanceDailyRecordEntity -> PostgreSQL (manager_member_attendances).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminMembersDirectoryMemberEntity } from '../../../../../backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';
import { AdminShiftsManagementShiftEntity } from '../../../../../backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-shift.entity.js';
import { AdminSeatsManagementSeatEntity } from '../../../../../backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-seat.entity.js';

export enum ManagerMemberAttendanceStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
  LATE = 'LATE',
  EXCUSED = 'EXCUSED',
}

export enum ManagerAttendanceCheckInMethod {
  MANUAL = 'MANUAL',
  QR_SCANNER = 'QR_SCANNER',
  BIOMETRIC = 'BIOMETRIC',
}

/**
 * TENANT_DB schema for daily member attendance logs, QR scans, overstay flags, and excused leaves.
 */
@Entity('manager_member_attendances')
@Unique('UQ_mgr_mem_att_member_date', ['gymId', 'memberId', 'attendanceDate'])
@Index('IDX_mgr_mem_att_gym_br_date', ['gymId', 'branchId', 'attendanceDate'])
@Index('IDX_mgr_mem_att_status', ['gymId', 'branchId', 'status'])
@Check('CHK_mgr_mem_att_overstay_nn', 'overstay_minutes >= 0')
export class ManagerAttendanceDailyRecordEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_mem_att_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'member_id', type: 'uuid', comment: 'Checked-in member FK (admin_members.id).' })
  declare memberId: string;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_mem_att_member_id' })
  declare member?: AdminMembersDirectoryMemberEntity;

  @Column({ name: 'shift_id', type: 'uuid', nullable: true, comment: 'Shift FK during attendance.' })
  declare shiftId: string | null;

  @ManyToOne(() => AdminShiftsManagementShiftEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'shift_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_mem_att_shift_id' })
  declare shift?: AdminShiftsManagementShiftEntity | null;

  @Column({ name: 'seat_id', type: 'uuid', nullable: true, comment: 'Occupied seat FK.' })
  declare seatId: string | null;

  @ManyToOne(() => AdminSeatsManagementSeatEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'seat_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_mem_att_seat_id' })
  declare seat?: AdminSeatsManagementSeatEntity | null;

  @Column({ name: 'attendance_date', type: 'date', comment: 'YYYY-MM-DD attendance date (Rule 71).' })
  declare attendanceDate: string;

  @Column({ name: 'status', type: 'enum', enum: ManagerMemberAttendanceStatus, default: ManagerMemberAttendanceStatus.PRESENT, comment: 'Daily attendance state.' })
  declare status: ManagerMemberAttendanceStatus;

  @Column({ name: 'in_time', type: 'varchar', length: 16, nullable: true, comment: 'HH:mm check-in time.' })
  declare inTime: string | null;

  @Column({ name: 'out_time', type: 'varchar', length: 16, nullable: true, comment: 'HH:mm check-out time.' })
  declare outTime: string | null;

  @Column({ name: 'check_in_method', type: 'enum', enum: ManagerAttendanceCheckInMethod, default: ManagerAttendanceCheckInMethod.MANUAL, comment: 'Source of attendance mark.' })
  declare checkInMethod: ManagerAttendanceCheckInMethod;

  @Column({ name: 'is_overstay', type: 'boolean', default: false, comment: 'Whether member stayed past shift end.' })
  declare isOverstay: boolean;

  @Column({ name: 'overstay_minutes', type: 'integer', default: 0, comment: 'Minutes stayed beyond shift end.' })
  declare overstayMinutes: number;

  @Column({ name: 'parent_notified', type: 'boolean', default: false, comment: 'Whether absentee alert was sent to parent.' })
  declare parentNotified: boolean;

  @Column({ name: 'excused', type: 'boolean', default: false, comment: 'Whether absence is excused.' })
  declare excused: boolean;

  @Column({ name: 'leave_reason', type: 'varchar', length: 255, nullable: true, comment: 'Approved leave reason.' })
  declare leaveReason: string | null;

  @Column({ name: 'leave_duration', type: 'varchar', length: 64, nullable: true, comment: 'Leave duration label (e.g., 10 Days).' })
  declare leaveDuration: string | null;

  @Column({ name: 'expected_return_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD expected return date (Rule 71).' })
  declare expectedReturnDate: string | null;
}
