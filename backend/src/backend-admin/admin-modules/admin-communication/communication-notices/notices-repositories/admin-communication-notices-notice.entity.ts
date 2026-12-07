// RESPONSIBILITY: TENANT_DB entity for library notices & announcements.
// FLOW: AdminCommunicationNoticesRepository -> AdminCommunicationNoticesNoticeEntity -> PostgreSQL (admin_notices).
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';

export enum AdminNoticePriority {
  STANDARD = 'STANDARD',
  URGENT = 'URGENT',
  EMERGENCY = 'EMERGENCY',
}

/**
 * TENANT_DB schema for notices broadcast to members.
 */
@Entity('admin_notices')
@Index('IDX_adm_notices_gym_valid', ['gymId', 'validTill'])
@Index('IDX_adm_notices_sa_id', ['superadminNoticeId'])
export class AdminCommunicationNoticesNoticeEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_notices_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'superadmin_notice_id', type: 'uuid', nullable: true, comment: 'Logical cross-DB reference to MASTER_DB.superadmin_communication_notices.id (Rule 39B).' })
  declare superadminNoticeId: string | null;
  @Column({ name: 'title', type: 'varchar', length: 160, comment: 'Notice headline.' })
  declare title: string;

  @Column({ name: 'message', type: 'text', comment: 'Notice body text.' })
  declare message: string;

  @Column({ name: 'valid_till', type: 'date', comment: 'YYYY-MM-DD expiry date (Rule 71).' })
  declare validTill: string;

  @Column({ name: 'priority', type: 'enum', enum: AdminNoticePriority, default: AdminNoticePriority.STANDARD, comment: 'Notice priority.' })
  declare priority: AdminNoticePriority;

  @Column({ name: 'channels', type: 'jsonb', default: () => "'[]'", comment: 'Delivery channels (WHATSAPP, EMAIL, SMS).' })
  declare channels: string[];
}
