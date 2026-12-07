// RESPONSIBILITY: TENANT_DB entity for library branch staff & managers.
// FLOW: AdminStaffDirectoryRepository -> AdminStaffDirectoryStaffEntity -> PostgreSQL (admin_staff).
import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { SuperadminBranchesOverviewManagerAssignmentEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-manager-assignment.entity.js';

export enum AdminStaffStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  DEACTIVATED = 'DEACTIVATED',
}

/**
 * TENANT_DB schema for branch managers and staff directory.
 */
@Entity('admin_staff')
@Unique('UQ_adm_staff_gym_username', ['gymId', 'username'])
@Unique('UQ_adm_staff_gym_email', ['gymId', 'email'])
@Index('IDX_adm_staff_gym_branch_status', ['gymId', 'branchId', 'status'])
@Index('IDX_adm_staff_master_user', ['masterUserId'])
export class AdminStaffDirectoryStaffEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_staff_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'master_user_id', type: 'uuid', nullable: true, comment: 'Logical cross-DB reference to MASTER_DB.users.id (Rule 39B).' })
  declare masterUserId: string | null;

  @Column({ name: 'branch_manager_assignment_id', type: 'uuid', nullable: true, comment: 'TENANT_DB FK to superadmin branch_manager_assignments.id.' })
  declare branchManagerAssignmentId: string | null;

  @ManyToOne(() => SuperadminBranchesOverviewManagerAssignmentEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'branch_manager_assignment_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_staff_mgr_assign_id' })
  declare branchManagerAssignment?: SuperadminBranchesOverviewManagerAssignmentEntity | null;

  @Column({ name: 'staff_code', type: 'varchar', length: 32, nullable: true, comment: 'Human-readable staff code (e.g., MGR-001, STF-001).' })
  declare staffCode: string | null;

  @Column({ name: 'name', type: 'varchar', length: 120, comment: 'Staff full name.' })
  declare name: string;

  @Column({ name: 'username', type: 'varchar', length: 60, comment: 'Unique staff login username.' })
  declare username: string;

  @Column({ name: 'email', type: 'varchar', length: 254, comment: 'Normalized lowercase email.' })
  declare email: string;

  @Column({ name: 'phone', type: 'varchar', length: 32, comment: 'Normalized contact phone.' })
  declare phone: string;

  @Column({ name: 'role_label', type: 'varchar', length: 40, default: 'Manager', comment: 'Staff role label.' })
  declare roleLabel: string;

  @Column({ name: 'status', type: 'enum', enum: AdminStaffStatus, default: AdminStaffStatus.ACTIVE, comment: 'Staff account status.' })
  declare status: AdminStaffStatus;

  @Column({ name: 'base_salary_minor', type: 'bigint', default: '0', comment: 'Monthly base salary in minor units (Rule 109).' })
  declare baseSalaryMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'last_active_at', type: 'timestamptz', nullable: true, comment: 'Last recorded staff activity timestamp.' })
  declare lastActiveAt: Date | null;

  @Column({ name: 'bank_details', type: 'jsonb', nullable: true, comment: 'Masked payout bank details { accountNoMasked, ifsc, bankName }.' })
  declare bankDetails: Record<string, string> | null;
}
