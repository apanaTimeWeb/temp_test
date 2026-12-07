// RESPONSIBILITY: TENANT_DB entity for Admin support tickets raised to platform support.
// FLOW: AdminSettingsSupportRepository -> AdminSettingsSupportTicketEntity -> PostgreSQL (admin_support_tickets).
import { Column, Entity, Index } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';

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
export class AdminSettingsSupportTicketEntity extends BaseBranchScopedEntity {
  @Column({ name: 'subject', type: 'varchar', length: 180, comment: 'Ticket subject.' })
  declare subject: string;

  @Column({ name: 'description', type: 'text', comment: 'Detailed issue description.' })
  declare description: string;

  @Column({ name: 'priority', type: 'enum', enum: AdminSupportTicketPriority, default: AdminSupportTicketPriority.MEDIUM, comment: 'Ticket priority.' })
  declare priority: AdminSupportTicketPriority;

  @Column({ name: 'status', type: 'enum', enum: AdminSupportTicketStatus, default: AdminSupportTicketStatus.OPEN, comment: 'Ticket lifecycle status.' })
  declare status: AdminSupportTicketStatus;
}
