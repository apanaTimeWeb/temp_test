// RESPONSIBILITY: TENANT_DB entity for staff leave requests.
// FLOW: AdminStaffAttendanceRepository -> AdminStaffAttendanceLeaveRequestEntity -> PostgreSQL (admin_staff_leave_requests).
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminStaffDirectoryStaffEntity } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-staff.entity.js';

export enum AdminStaffLeaveStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum AdminStaffLeaveType {
  CASUAL = 'CASUAL',
  SICK = 'SICK',
  VACATION = 'VACATION',
  EMERGENCY = 'EMERGENCY',
  UNPAID = 'UNPAID',
}

/**
 * TENANT_DB schema for staff leave applications.
 */
@Entity('admin_staff_leave_requests')
@Index('IDX_adm_stf_lv_gym_status', ['gymId', 'branchId', 'status'])
export class AdminStaffAttendanceLeaveRequestEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_stf_lv_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'staff_id', type: 'uuid', comment: 'Staff member FK.' })
  declare staffId: string;

  @ManyToOne(() => AdminStaffDirectoryStaffEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'staff_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_stf_lv_staff_id' })
  declare staff?: AdminStaffDirectoryStaffEntity;

  @Column({ name: 'from_date', type: 'date', comment: 'YYYY-MM-DD leave start date.' })
  declare fromDate: string;

  @Column({ name: 'to_date', type: 'date', comment: 'YYYY-MM-DD leave end date.' })
  declare toDate: string;

  @Column({ name: 'leave_type', type: 'enum', enum: AdminStaffLeaveType, default: AdminStaffLeaveType.CASUAL, comment: 'Leave category.' })
  declare leaveType: AdminStaffLeaveType;

  @Column({ name: 'days_count', type: 'integer', default: 1, comment: 'Number of leave days requested.' })
  declare daysCount: number;

  @Column({ name: 'reason', type: 'varchar', length: 255, comment: 'Leave reason.' })
  declare reason: string;

  @Column({ name: 'status', type: 'enum', enum: AdminStaffLeaveStatus, default: AdminStaffLeaveStatus.PENDING, comment: 'Approval status.' })
  declare status: AdminStaffLeaveStatus;
}
