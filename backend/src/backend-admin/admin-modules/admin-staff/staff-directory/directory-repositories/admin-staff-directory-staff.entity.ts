// RESPONSIBILITY: TENANT_DB entity for library branch staff & managers.
// FLOW: AdminStaffDirectoryRepository -> AdminStaffDirectoryStaffEntity -> PostgreSQL (admin_staff).
import { Column, Entity, Index, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';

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
export class AdminStaffDirectoryStaffEntity extends BaseBranchScopedEntity {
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
}
