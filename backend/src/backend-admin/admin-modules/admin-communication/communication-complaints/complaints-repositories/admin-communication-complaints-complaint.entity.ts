// RESPONSIBILITY: TENANT_DB entity for member complaints & resolution tracking.
// FLOW: AdminCommunicationComplaintsRepository -> AdminCommunicationComplaintsComplaintEntity -> PostgreSQL (admin_complaints).
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminMembersDirectoryMemberEntity } from '../../../admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';

export enum AdminComplaintStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
}

export enum AdminComplaintPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

/**
 * TENANT_DB schema for member complaints (including anonymous submissions).
 */
@Entity('admin_complaints')
@Index('IDX_adm_comp_gym_status', ['gymId', 'branchId', 'status'])
export class AdminCommunicationComplaintsComplaintEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_comp_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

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

  @Column({ name: 'priority', type: 'enum', enum: AdminComplaintPriority, default: AdminComplaintPriority.MEDIUM, comment: 'Urgency priority.' })
  declare priority: AdminComplaintPriority;

  @Column({ name: 'category', type: 'varchar', length: 64, nullable: true, comment: 'Complaint category (e.g., HVAC & Cooling, Network & Wi-Fi).' })
  declare category: string | null;

  @Column({ name: 'is_escalated_to_hq', type: 'boolean', default: false, comment: 'Whether escalated to Superadmin/HQ.' })
  declare isEscalatedToHq: boolean;

  @Column({ name: 'seat_number', type: 'varchar', length: 40, nullable: true, comment: 'Related seat or locker label.' })
  declare seatNumber: string | null;

  @Column({ name: 'student_phone', type: 'varchar', length: 32, nullable: true, comment: 'Contact phone snapshot.' })
  declare studentPhone: string | null;

  @Column({ name: 'resolved_by', type: 'varchar', length: 120, nullable: true, comment: 'Staff/admin who resolved the complaint.' })
  declare resolvedBy: string | null;

  @Column({ name: 'resolved_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD resolution date (Rule 71).' })
  declare resolvedDate: string | null;

  @Column({ name: 'resolved_note', type: 'text', nullable: true, comment: 'Resolution summary notes.' })
  declare resolvedNote: string | null;
}
