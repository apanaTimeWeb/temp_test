// RESPONSIBILITY: TENANT_DB entity for member payment reliability & trust scores (Rule 39A).
// FLOW: ManagerFinanceTrustScoresRepository -> ManagerFinanceTrustScoresScoreEntity -> PostgreSQL (manager_member_trust_scores).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminMembersDirectoryMemberEntity } from '../../../../../backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';

export enum ManagerTrustBadge {
  RELIABLE = 'RELIABLE',
  MODERATE = 'MODERATE',
  LOW = 'LOW',
}

/**
 * TENANT_DB schema for member fee payment trust scores & reliability badges.
 */
@Entity('manager_member_trust_scores')
@Unique('UQ_mgr_trust_gym_member', ['gymId', 'memberId'])
@Index('IDX_mgr_trust_gym_br_badge', ['gymId', 'branchId', 'badge'])
@Check('CHK_mgr_trust_score_rng', 'trust_score BETWEEN 0 AND 100')
export class ManagerFinanceTrustScoresScoreEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_trust_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'member_id', type: 'uuid', comment: 'Scored member FK (admin_members.id).' })
  declare memberId: string;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_trust_member_id' })
  declare member?: AdminMembersDirectoryMemberEntity;

  @Column({ name: 'trust_score', type: 'integer', default: 100, comment: 'Calculated reliability score (0-100).' })
  declare trustScore: number;

  @Column({ name: 'total_promises', type: 'integer', default: 0, comment: 'Total payment promises made.' })
  declare totalPromises: number;

  @Column({ name: 'times_changed', type: 'integer', default: 0, comment: 'Total reschedules across promises.' })
  declare timesChanged: number;

  @Column({ name: 'fulfilled_count', type: 'integer', default: 0, comment: 'Total promises honored on time.' })
  declare fulfilledCount: number;

  @Column({ name: 'badge', type: 'enum', enum: ManagerTrustBadge, default: ManagerTrustBadge.RELIABLE, comment: 'Trust tier badge.' })
  declare badge: ManagerTrustBadge;
}
