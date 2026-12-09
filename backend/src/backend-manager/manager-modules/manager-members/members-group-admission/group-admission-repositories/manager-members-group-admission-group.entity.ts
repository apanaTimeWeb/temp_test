// RESPONSIBILITY: TENANT_DB entity for bulk/group student admissions (Rule 39A).
// FLOW: ManagerMembersGroupAdmissionRepository -> ManagerMembersGroupAdmissionGroupEntity -> PostgreSQL (manager_admission_groups).
import { Check, Column, Entity, Index } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

export enum ManagerGroupAdmissionStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

/**
 * TENANT_DB schema for bulk/institutional group admissions.
 */
@Entity('manager_admission_groups')
@Index('IDX_mgr_grp_adm_gym_br_st', ['libraryId', 'branchId', 'status'])
@Check('CHK_mgr_grp_adm_cnt_pos', 'member_count >= 1')
@Check('CHK_mgr_grp_adm_fee_nonneg', 'total_fee_minor >= 0 AND discount_minor >= 0')
export class ManagerMembersGroupAdmissionGroupEntity extends BaseBranchScopedEntity {

  @Column({ name: 'group_name', type: 'varchar', length: 160, comment: 'Batch or coaching group display name.' })
  declare groupName: string;

  @Column({ name: 'organization_name', type: 'varchar', length: 160, nullable: true, comment: 'Optional coaching institute or college name.' })
  declare organizationName: string | null;

  @Column({ name: 'coordinator_name', type: 'varchar', length: 120, comment: 'Primary group coordinator name.' })
  declare coordinatorName: string;

  @Column({ name: 'coordinator_phone', type: 'varchar', length: 32, comment: 'Coordinator contact phone.' })
  declare coordinatorPhone: string;

  @Column({ name: 'plan_id', type: 'uuid', nullable: true, comment: 'Default membership plan applied to group.' })
  declare planId: string | null;


  @Column({ name: 'member_count', type: 'integer', default: 1, comment: 'Number of members enrolled in group.' })
  declare memberCount: number;

  @Column({ name: 'discount_minor', type: 'bigint', default: '0', comment: 'Group bundle discount in minor units (Rule 109).' })
  declare discountMinor: string;

  @Column({ name: 'total_fee_minor', type: 'bigint', default: '0', comment: 'Net group admission fee in minor units (Rule 109).' })
  declare totalFeeMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'status', type: 'enum', enum: ManagerGroupAdmissionStatus, default: ManagerGroupAdmissionStatus.COMPLETED, comment: 'Group admission status.' })
  declare status: ManagerGroupAdmissionStatus;
}
