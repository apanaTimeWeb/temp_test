// RESPONSIBILITY: TENANT_DB entity for branch-level admin configuration extensions (Rule 39A preserves `branches` ownership in superadmin).
// FLOW: repositories -> AdminSettingsBranchesBranchSettingEntity -> table admin_branch_settings

import { Check, Column, Entity, Index, Unique } from 'typeorm';

import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

export enum AdminBranchOperationalStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

/**
 * TENANT_DB schema for branch-scoped operational settings managed by Admin.
 */
@Entity('admin_branch_settings')
@Unique('UQ_adm_br_set_gym_branch', ['libraryId', 'branchId'])
@Index('IDX_adm_br_set_gym_status', ['libraryId', 'status'])
@Check('CHK_adm_br_set_cap', 'total_capacity >= 0')
@Check('CHK_adm_br_set_locker_cap', 'locker_capacity >= 0')
export class AdminSettingsBranchesBranchSettingEntity extends BaseBranchScopedEntity {
  @Column({ name: 'manager_name', type: 'varchar', length: 120, nullable: true, comment: 'Assigned branch manager display name.' })
  declare managerName: string | null;

  @Column({ name: 'timing_label', type: 'varchar', length: 120, nullable: true, comment: 'Branch operating hours summary.' })
  declare timingLabel: string | null;

  @Column({ name: 'total_capacity', type: 'integer', default: 0, comment: 'Configured total seating capacity.' })
  declare totalCapacity: number;

  @Column({ name: 'locker_capacity', type: 'integer', default: 0, comment: 'Optional branch locker capacity limit (0 = no hard cap).' })
  declare lockerCapacity: number;

  @Column({ name: 'total_floors', type: 'integer', default: 1, comment: 'Total number of study floors in the branch.' })
  declare totalFloors: number;

  @Column({ name: 'establishment_date', type: 'varchar', length: 32, nullable: true, comment: 'Branch establishment date label.' })
  declare establishmentDate: string | null;

  @Column({ name: 'library_type', type: 'varchar', length: 32, default: 'Private', comment: 'Library ownership type (Private, Trust, Franchise).' })
  declare libraryType: string;

  @Column({ name: 'support_phone', type: 'varchar', length: 32, nullable: true, comment: 'Branch student support phone.' })
  declare supportPhone: string | null;

  @Column({ name: 'support_email', type: 'varchar', length: 254, nullable: true, comment: 'Branch student support email.' })
  declare supportEmail: string | null;

  @Column({ name: 'address_override', type: 'text', nullable: true, comment: 'Admin-managed operational address override.' })
  declare addressOverride: string | null;

  @Column({ name: 'wifi_ssid', type: 'varchar', length: 120, nullable: true, comment: 'Student Wi-Fi SSID.' })
  declare wifiSsid: string | null;

  @Column({ name: 'wifi_password', type: 'varchar', length: 120, nullable: true, comment: 'Student Wi-Fi password.' })
  declare wifiPassword: string | null;

  @Column({ name: 'wifi_security', type: 'varchar', length: 32, default: 'WPA', comment: 'Wi-Fi encryption protocol.' })
  declare wifiSecurity: string;

  @Column({ name: 'wifi_frequency', type: 'varchar', length: 80, nullable: true, comment: 'Wi-Fi band description.' })
  declare wifiFrequency: string | null;

  @Column({ name: 'wifi_instructions', type: 'text', nullable: true, comment: 'Student Wi-Fi connection instructions.' })
  declare wifiInstructions: string | null;

  @Column({ name: 'status', type: 'enum', enum: AdminBranchOperationalStatus, default: AdminBranchOperationalStatus.ACTIVE, comment: 'Operational status.' })
  declare status: AdminBranchOperationalStatus;
}
