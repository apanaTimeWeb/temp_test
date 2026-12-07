// RESPONSIBILITY: TENANT_DB entity for persistent in-app notifications (Rule 111).
// FLOW: AdminCommunicationNotificationCenterRepository -> AdminCommunicationNotificationCenterNotificationEntity -> PostgreSQL (admin_notifications).
import { Column, Entity, Index } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';

/**
 * TENANT_DB schema for persistent Admin notification center items (Rule 111).
 */
@Entity('admin_notifications')
@Index('IDX_adm_notif_gym_read', ['gymId', 'isRead'])
export class AdminCommunicationNotificationCenterNotificationEntity extends BaseBranchScopedEntity {
  @Column({ name: 'title', type: 'varchar', length: 160, comment: 'Notification title.' })
  declare title: string;

  @Column({ name: 'message', type: 'text', comment: 'Notification body.' })
  declare message: string;

  @Column({ name: 'category', type: 'varchar', length: 64, default: 'GENERAL', comment: 'Notification category.' })
  declare category: string;

  @Column({ name: 'is_read', type: 'boolean', default: false, comment: 'Read flag.' })
  declare isRead: boolean;
}
