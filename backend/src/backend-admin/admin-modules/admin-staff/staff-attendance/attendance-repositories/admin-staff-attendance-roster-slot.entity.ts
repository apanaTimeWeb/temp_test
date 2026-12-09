// RESPONSIBILITY: TENANT_DB entity for weekly staff shift roster assignments.
// FLOW: AdminStaffAttendanceRepository -> AdminStaffAttendanceRosterSlotEntity -> PostgreSQL (admin_staff_roster_slots).
import { Column, Entity, Index } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

/**
 * TENANT_DB schema for recurring weekly staff shift roster slots.
 */
@Entity('admin_staff_roster_slots')
@Index('IDX_adm_stf_ros_gym_branch', ['libraryId', 'branchId'])
export class AdminStaffAttendanceRosterSlotEntity extends BaseBranchScopedEntity {

  @Column({ name: 'staff_id', type: 'uuid', comment: 'Assigned staff member FK.' })
  declare staffId: string;


  @Column({ name: 'shift_type', type: 'varchar', length: 32, comment: 'Shift slot type (MORNING, EVENING, NIGHT).' })
  declare shiftType: string;

  @Column({ name: 'timing', type: 'varchar', length: 64, comment: 'Shift timing display string (e.g., 07:00 AM - 03:00 PM).' })
  declare timing: string;

  @Column({ name: 'days_active', type: 'jsonb', default: () => "'[]'", comment: 'Active weekday abbreviations (Mon..Sun).' })
  declare daysActive: string[];
}
