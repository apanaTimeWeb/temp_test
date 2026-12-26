// RESPONSIBILITY: TENANT_DB entity for Admin support tickets raised to platform support.
// FLOW: repositories -> AdminSettingsSupportTicketEntity -> table admin_support_tickets

import { Column, Entity, Index } from 'typeorm';

import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

export enum AdminSupportTicketPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum AdminSupportTicketStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

/**
 * TENANT_DB schema for support tickets submitted from the Admin portal.
 */
@Entity('admin_support_tickets')
@Index('IDX_adm_sup_tkt_gym_status', ['libraryId', 'status'])
@Index('IDX_adm_sup_tkt_sa_id', ['superadminTicketId'])
export class AdminSettingsSupportTicketEntity extends BaseBranchScopedEntity {

  @Column({ name: 'superadmin_ticket_id', type: 'uuid', nullable: true, comment: 'Logical cross-DB reference to MASTER_DB.superadmin_support_tickets.id (Rule 39B).' })
  declare superadminTicketId: string | null;
  @Column({ name: 'ticket_code', type: 'varchar', length: 32, nullable: true, comment: 'Human-readable ticket code (e.g., TKT-1042).' })
  declare ticketCode: string | null;

  @Column({ name: 'category', type: 'varchar', length: 64, default: 'GENERAL', comment: 'Ticket category (BUG, FEATURE, BILLING).' })
  declare category: string;

  @Column({ name: 'subject', type: 'varchar', length: 180, comment: 'Ticket subject.' })
  declare subject: string;

  @Column({ name: 'description', type: 'text', comment: 'Detailed issue description.' })
  declare description: string;

  @Column({ name: 'replies_count', type: 'integer', default: 0, comment: 'Cached reply count.' })
  declare repliesCount: number;

  @Column({ name: 'messages', type: 'jsonb', default: () => "'[]'::jsonb", comment: 'Thread message entries mirrored with HQ support.' })
  declare messages: Array<Record<string, unknown>>;

  @Column({ name: 'resolution_notes', type: 'text', nullable: true, comment: 'Final resolution summary from support team.' })
  declare resolutionNotes: string | null;

  @Column({ name: 'revision', type: 'integer', default: 1, comment: 'Optimistic revision counter.' })
  declare revision: number;

  @Column({ name: 'priority', type: 'enum', enum: AdminSupportTicketPriority, default: AdminSupportTicketPriority.MEDIUM, comment: 'Ticket priority.' })
  declare priority: AdminSupportTicketPriority;

  @Column({ name: 'status', type: 'enum', enum: AdminSupportTicketStatus, default: AdminSupportTicketStatus.OPEN, comment: 'Ticket lifecycle status.' })
  declare status: AdminSupportTicketStatus;

  @Column({ name: 'attachment_storage_key', type: 'varchar', length: 128, nullable: true, select: false, comment: 'Private server-side UUID filename for uploaded support attachment.' })
  declare attachmentStorageKey: string | null;

  @Column({ name: 'attachment_name', type: 'varchar', length: 255, nullable: true, comment: 'Sanitized original display name of uploaded support attachment.' })
  declare attachmentName: string | null;

  @Column({ name: 'attachment_mime', type: 'varchar', length: 64, nullable: true, comment: 'Verified MIME type of uploaded support attachment.' })
  declare attachmentMime: string | null;

  @Column({ name: 'attachment_size_bytes', type: 'integer', nullable: true, comment: 'Size in bytes of uploaded support attachment.' })
  declare attachmentSizeBytes: number | null;

  @Column({ name: 'created_by_user_id', type: 'uuid', nullable: true, comment: 'Verified actor user ID who created the ticket.' })
  declare createdByUserId: string | null;

  @Column({ name: 'created_by_name', type: 'varchar', length: 120, nullable: true, comment: 'Snapshot display name of ticket creator.' })
  declare createdByName: string | null;

  @Column({ name: 'created_by_role', type: 'varchar', length: 64, nullable: true, comment: 'Snapshot role of ticket creator.' })
  declare createdByRole: string | null;
}
