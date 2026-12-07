// RESPONSIBILITY: TENANT_DB entity for persistent in-app notifications (Rule 111).
// FLOW: AdminCommunicationNotificationCenterRepository -> AdminCommunicationNotificationCenterNotificationEntity -> PostgreSQL (admin_notifications).
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';

export enum AdminNotificationPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

/**
 * TENANT_DB schema for persistent Admin notification center items (Rule 111).
 */
@Entity('admin_notifications')
@Index('IDX_adm_notif_gym_read', ['gymId', 'isRead'])
export class AdminCommunicationNotificationCenterNotificationEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_notif_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'title', type: 'varchar', length: 160, comment: 'Notification title.' })
  declare title: string;

  @Column({ name: 'message', type: 'text', comment: 'Notification body.' })
  declare message: string;

  @Column({ name: 'category', type: 'varchar', length: 64, default: 'GENERAL', comment: 'Notification category.' })
  declare category: string;

  @Column({ name: 'priority', type: 'enum', enum: AdminNotificationPriority, default: AdminNotificationPriority.MEDIUM, comment: 'Notification priority.' })
  declare priority: AdminNotificationPriority;

  @Column({ name: 'icon', type: 'varchar', length: 16, nullable: true, comment: 'Optional notification icon/emoji.' })
  declare icon: string | null;

  @Column({ name: 'action_link', type: 'varchar', length: 255, nullable: true, comment: 'Optional deep link route.' })
  declare actionLink: string | null;

  @Column({ name: 'is_read', type: 'boolean', default: false, comment: 'Read flag.' })
  declare isRead: boolean;
}
