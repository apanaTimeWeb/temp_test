// RESPONSIBILITY: TENANT_DB entity for library notices & announcements.
// FLOW: repositories -> AdminCommunicationNoticesNoticeEntity -> table admin_notices

import { Column, Entity, Index } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity.js';

export enum AdminNoticePriority {
  STANDARD = 'STANDARD',
  URGENT = 'URGENT',
  EMERGENCY = 'EMERGENCY',
}

/**
 * TENANT_DB schema for notices broadcast to members (nullable branch_id = ALL_BRANCHES).
 */
@Entity('admin_notices')
@Index('IDX_adm_notices_gym_valid', ['libraryId', 'validTill'])
@Index('IDX_adm_notices_sa_id', ['superadminNoticeId'])
export class AdminCommunicationNoticesNoticeEntity extends BaseTenantEntity {
  @Column({ name: 'branch_id', type: 'uuid', nullable: true, comment: 'Target branch UUID; NULL indicates an ALL_BRANCHES network-wide notice.' })
  declare branchId: string | null;

  @Column({ name: 'created_by_id', type: 'uuid', nullable: true, comment: 'Verified actor UUID who created this notice.' })
  declare createdById: string | null;

  @Column({ name: 'updated_by_id', type: 'uuid', nullable: true, comment: 'Verified actor UUID who last updated this notice.' })
  declare updatedById: string | null;

  @Column({ name: 'created_by_name', type: 'varchar', length: 120, nullable: true, comment: 'Display attribution snapshot of the notice author.' })
  declare createdByName: string | null;

  @Column({ name: 'superadmin_notice_id', type: 'uuid', nullable: true, comment: 'Logical cross-DB reference to MASTER_DB.superadmin_communication_notices_records.id (Rule 39B).' })
  declare superadminNoticeId: string | null;
  @Column({ name: 'title', type: 'varchar', length: 160, comment: 'Notice headline.' })
  declare title: string;

  @Column({ name: 'message', type: 'text', comment: 'Notice body text.' })
  declare message: string;

  @Column({ name: 'valid_till', type: 'date', comment: 'YYYY-MM-DD expiry date (Rule 71).' })
  declare validTill: string;

  @Column({ name: 'priority', type: 'enum', enum: AdminNoticePriority, default: AdminNoticePriority.STANDARD, comment: 'Notice priority.' })
  declare priority: AdminNoticePriority;

  @Column({ name: 'channels', type: 'jsonb', default: () => "'[]'", comment: 'Delivery channels (IN_APP, WHATSAPP, EMAIL, SMS).' })
  declare channels: string[];

  @Column({ name: 'target_roles', type: 'jsonb', default: () => `'["ADMIN","MANAGER"]'`, comment: 'Target portal roles allowed to view this notice.' })
  declare targetRoles: string[];
}
