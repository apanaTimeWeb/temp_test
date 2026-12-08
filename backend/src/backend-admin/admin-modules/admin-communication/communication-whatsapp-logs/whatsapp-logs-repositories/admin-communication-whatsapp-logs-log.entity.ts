// RESPONSIBILITY: TENANT_DB entity for WhatsApp dispatch delivery logs.
// FLOW: AdminCommunicationWhatsappLogsRepository -> AdminCommunicationWhatsappLogsLogEntity -> PostgreSQL (admin_whatsapp_logs).
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminMembersDirectoryMemberEntity } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';
import { AdminCommunicationWhatsappTemplatesTemplateEntity } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-repositories/admin-communication-whatsapp-templates-template.entity.js';

export enum AdminWhatsappDeliveryStatus {
  QUEUED = 'QUEUED',
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
}

/**
 * TENANT_DB schema for outbound WhatsApp message delivery audit logs.
 */
@Entity('admin_whatsapp_logs')
@Index('IDX_adm_wa_log_gym_status', ['gymId', 'branchId', 'status'])
export class AdminCommunicationWhatsappLogsLogEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_wa_log_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'member_id', type: 'uuid', nullable: true, comment: 'Target member FK.' })
  declare memberId: string | null;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_wa_log_member_id' })
  declare member?: AdminMembersDirectoryMemberEntity | null;

  @Column({ name: 'template_id', type: 'uuid', nullable: true, comment: 'Used template FK.' })
  declare templateId: string | null;

  @ManyToOne(() => AdminCommunicationWhatsappTemplatesTemplateEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'template_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_wa_log_template_id' })
  declare template?: AdminCommunicationWhatsappTemplatesTemplateEntity | null;

  @Column({ name: 'recipient_phone', type: 'varchar', length: 32, comment: 'Normalized recipient phone.' })
  declare recipientPhone: string;

  @Column({ name: 'status', type: 'enum', enum: AdminWhatsappDeliveryStatus, default: AdminWhatsappDeliveryStatus.QUEUED, comment: 'Delivery status.' })
  declare status: AdminWhatsappDeliveryStatus;

  @Column({ name: 'message_type', type: 'varchar', length: 32, nullable: true, comment: 'Message type (receipt, renewal, welcome, fee_reminder, notice).' })
  declare messageType: string | null;

  @Column({ name: 'dispatch_mode', type: 'varchar', length: 32, nullable: true, comment: 'Dispatch channel mode (auto_api_single, manual_free_web).' })
  declare dispatchMode: string | null;

  @Column({ name: 'message_content', type: 'text', nullable: true, comment: 'Rendered WhatsApp message text.' })
  declare messageContent: string | null;

  @Column({ name: 'error_message', type: 'varchar', length: 255, nullable: true, comment: 'Failure reason when status is FAILED.' })
  declare errorMessage: string | null;

  @Column({ name: 'provider_message_id', type: 'varchar', length: 128, nullable: true, comment: 'External WhatsApp provider ID.' })
  declare providerMessageId: string | null;
}
