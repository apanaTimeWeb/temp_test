// RESPONSIBILITY: TENANT_DB entity for member complaints & resolution tracking.
// FLOW: AdminCommunicationComplaintsRepository -> AdminCommunicationComplaintsComplaintEntity -> PostgreSQL (admin_complaints).
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { AdminMembersDirectoryMemberEntity } from '../../../admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';

export enum AdminComplaintStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
}

/**
 * TENANT_DB schema for member complaints (including anonymous submissions).
 */
@Entity('admin_complaints')
@Index('IDX_adm_comp_gym_status', ['gymId', 'branchId', 'status'])
export class AdminCommunicationComplaintsComplaintEntity extends BaseBranchScopedEntity {
  @Column({ name: 'member_id', type: 'uuid', nullable: true, comment: 'Optional member FK (null if anonymous).' })
  declare memberId: string | null;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_comp_member_id' })
  declare member?: AdminMembersDirectoryMemberEntity | null;

  @Column({ name: 'anonymous', type: 'boolean', default: false, comment: 'Whether identity is hidden.' })
  declare anonymous: boolean;

  @Column({ name: 'subject', type: 'varchar', length: 160, comment: 'Complaint title/subject.' })
  declare subject: string;

  @Column({ name: 'description', type: 'text', comment: 'Complaint details.' })
  declare description: string;

  @Column({ name: 'status', type: 'enum', enum: AdminComplaintStatus, default: AdminComplaintStatus.OPEN, comment: 'Resolution status.' })
  declare status: AdminComplaintStatus;
}
