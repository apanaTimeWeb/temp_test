// RESPONSIBILITY: TENANT_DB entity for weekly staff shift roster assignments.
// FLOW: AdminStaffAttendanceRepository -> AdminStaffAttendanceRosterSlotEntity -> PostgreSQL (admin_staff_roster_slots).
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminStaffDirectoryStaffEntity } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-staff.entity.js';

/**
 * TENANT_DB schema for recurring weekly staff shift roster slots.
 */
@Entity('admin_staff_roster_slots')
@Index('IDX_adm_stf_ros_gym_branch', ['gymId', 'branchId'])
export class AdminStaffAttendanceRosterSlotEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_stf_ros_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'staff_id', type: 'uuid', comment: 'Assigned staff member FK.' })
  declare staffId: string;

  @ManyToOne(() => AdminStaffDirectoryStaffEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'staff_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_stf_ros_staff_id' })
  declare staff?: AdminStaffDirectoryStaffEntity;

  @Column({ name: 'shift_type', type: 'varchar', length: 32, comment: 'Shift slot type (MORNING, EVENING, NIGHT).' })
  declare shiftType: string;

  @Column({ name: 'timing', type: 'varchar', length: 64, comment: 'Shift timing display string (e.g., 07:00 AM - 03:00 PM).' })
  declare timing: string;

  @Column({ name: 'days_active', type: 'jsonb', default: () => "'[]'", comment: 'Active weekday abbreviations (Mon..Sun).' })
  declare daysActive: string[];
}
