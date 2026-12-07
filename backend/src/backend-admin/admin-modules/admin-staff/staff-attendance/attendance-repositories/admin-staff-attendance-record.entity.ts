// RESPONSIBILITY: TENANT_DB entity for daily staff attendance logs.
// FLOW: AdminStaffAttendanceRepository -> AdminStaffAttendanceRecordEntity -> PostgreSQL (admin_staff_attendance).
import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { AdminStaffDirectoryStaffEntity } from '../../staff-directory/directory-repositories/admin-staff-directory-staff.entity.js';

export enum AdminStaffAttendanceStatus {
  PRESENT = 'PRESENT',
  LATE = 'LATE',
  ABSENT = 'ABSENT',
  ON_LEAVE = 'ON_LEAVE',
}

/**
 * TENANT_DB schema for daily staff attendance & regularization.
 */
@Entity('admin_staff_attendance')
@Unique('UQ_adm_stf_att_staff_dt', ['gymId', 'staffId', 'attendanceDate'])
@Index('IDX_adm_stf_att_gym_branch_dt', ['gymId', 'branchId', 'attendanceDate'])
export class AdminStaffAttendanceRecordEntity extends BaseBranchScopedEntity {
  @Column({ name: 'staff_id', type: 'uuid', comment: 'Staff member FK.' })
  declare staffId: string;

  @ManyToOne(() => AdminStaffDirectoryStaffEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'staff_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_stf_att_staff_id' })
  declare staff?: AdminStaffDirectoryStaffEntity;

  @Column({ name: 'attendance_date', type: 'date', comment: 'YYYY-MM-DD attendance date (Rule 71).' })
  declare attendanceDate: string;

  @Column({ name: 'shift_name', type: 'varchar', length: 80, nullable: true, comment: 'Assigned shift label.' })
  declare shiftName: string | null;

  @Column({ name: 'status', type: 'enum', enum: AdminStaffAttendanceStatus, comment: 'Attendance status.' })
  declare status: AdminStaffAttendanceStatus;

  @Column({ name: 'check_in_at', type: 'timestamptz', nullable: true, comment: 'UTC check-in timestamp.' })
  declare checkInAt: Date | null;

  @Column({ name: 'check_out_at', type: 'timestamptz', nullable: true, comment: 'UTC check-out timestamp.' })
  declare checkOutAt: Date | null;

  @Column({ name: 'regularization_note', type: 'varchar', length: 255, nullable: true, comment: 'Optional regularization remark.' })
  declare regularizationNote: string | null;
}
