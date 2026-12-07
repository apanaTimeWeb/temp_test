// RESPONSIBILITY: TENANT_DB entity for graduated/alumni member records (Rule 39A).
// FLOW: ManagerMembersAlumniRepository -> ManagerMembersAlumniRecordEntity -> PostgreSQL (manager_alumni_records).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminMembersDirectoryMemberEntity } from '../../../../../backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';

export enum ManagerAlumniCurrentStatus {
  CLEARED_EXAM = 'CLEARED_EXAM',
  EMPLOYED = 'EMPLOYED',
  HIGHER_STUDIES = 'HIGHER_STUDIES',
  OTHER = 'OTHER',
}

export enum ManagerAlumniDepositStatus {
  HELD = 'HELD',
  SETTLED = 'SETTLED',
  REFUNDED = 'REFUNDED',
  NONE = 'NONE',
}

/**
 * TENANT_DB schema for library alumni achievements & exit settlement snapshots.
 */
@Entity('manager_alumni_records')
@Unique('UQ_mgr_alumni_gym_member', ['gymId', 'memberId'])
@Index('IDX_mgr_alumni_gym_br_status', ['gymId', 'branchId', 'currentStatus'])
@Check('CHK_mgr_alumni_dep_nonneg', 'deposit_amount_minor >= 0')
export class ManagerMembersAlumniRecordEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_alumni_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'member_id', type: 'uuid', comment: 'Graduated member FK (admin_members.id).' })
  declare memberId: string;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_alumni_member_id' })
  declare member?: AdminMembersDirectoryMemberEntity;

  @Column({ name: 'left_date', type: 'date', comment: 'YYYY-MM-DD exit/graduation date (Rule 71).' })
  declare leftDate: string;

  @Column({ name: 'duration_label', type: 'varchar', length: 64, nullable: true, comment: 'Study duration summary (e.g., 14 Months).' })
  declare durationLabel: string | null;

  @Column({ name: 'exam_name', type: 'varchar', length: 120, nullable: true, comment: 'Target exam cleared or prepared for.' })
  declare examName: string | null;

  @Column({ name: 'designation', type: 'varchar', length: 160, nullable: true, comment: 'Rank, role, or institution achieved.' })
  declare designation: string | null;

  @Column({ name: 'testimonial', type: 'text', nullable: true, comment: 'Alumni testimonial quote.' })
  declare testimonial: string | null;

  @Column({ name: 'current_status', type: 'enum', enum: ManagerAlumniCurrentStatus, default: ManagerAlumniCurrentStatus.OTHER, comment: 'Current alumni career/academic outcome.' })
  declare currentStatus: ManagerAlumniCurrentStatus;

  @Column({ name: 'deposit_settlement_status', type: 'enum', enum: ManagerAlumniDepositStatus, default: ManagerAlumniDepositStatus.NONE, comment: 'Security deposit closure state.' })
  declare depositSettlementStatus: ManagerAlumniDepositStatus;

  @Column({ name: 'deposit_amount_minor', type: 'bigint', default: '0', comment: 'Deposit amount snapshot in minor units (Rule 109).' })
  declare depositAmountMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;
}
