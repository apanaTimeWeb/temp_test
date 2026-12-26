// RESPONSIBILITY: TENANT_DB entity for persistent in-app notifications (Rule 111).
// FLOW: repositories -> AdminCommunicationNotificationCenterNotificationEntity -> table admin_notifications

import { Column, Entity, Index } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity.js';

export enum AdminNotificationPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

/**
 * TENANT_DB schema for persistent Admin notification center items (Rule 111; nullable branch_id per migration 1796600000106).
 */
@Entity('admin_notifications')
@Index('IDX_adm_notif_gym_read', ['libraryId', 'isRead'])
export class AdminCommunicationNotificationCenterNotificationEntity extends BaseTenantEntity {
  @Column({ name: 'branch_id', type: 'uuid', nullable: true, comment: 'Target branch UUID; NULL indicates a library-wide notification.' })
  declare branchId: string | null;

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

  @Column({ name: 'source_notice_id', type: 'uuid', nullable: true, comment: 'Logical link to MASTER_DB.superadmin_communication_notices_records.id when originated from a Platform Notice.' })
  declare sourceNoticeId: string | null;

  @Column({ name: 'target_roles', type: 'jsonb', default: () => `'["ADMIN","MANAGER"]'`, comment: 'Target portal roles allowed to see this bell notification.' })
  declare targetRoles: string[];
}
