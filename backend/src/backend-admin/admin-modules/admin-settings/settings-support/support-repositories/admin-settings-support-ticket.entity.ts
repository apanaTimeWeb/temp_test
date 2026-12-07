// RESPONSIBILITY: TENANT_DB entity for Admin support tickets raised to platform support.
// FLOW: AdminSettingsSupportRepository -> AdminSettingsSupportTicketEntity -> PostgreSQL (admin_support_tickets).
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';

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
@Index('IDX_adm_sup_tkt_gym_status', ['gymId', 'status'])
@Index('IDX_adm_sup_tkt_sa_id', ['superadminTicketId'])
export class AdminSettingsSupportTicketEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_sup_tkt_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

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

  @Column({ name: 'priority', type: 'enum', enum: AdminSupportTicketPriority, default: AdminSupportTicketPriority.MEDIUM, comment: 'Ticket priority.' })
  declare priority: AdminSupportTicketPriority;

  @Column({ name: 'status', type: 'enum', enum: AdminSupportTicketStatus, default: AdminSupportTicketStatus.OPEN, comment: 'Ticket lifecycle status.' })
  declare status: AdminSupportTicketStatus;
}
