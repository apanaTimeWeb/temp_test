// RESPONSIBILITY: TENANT_DB entity for WhatsApp message templates.
// FLOW: AdminCommunicationWhatsappTemplatesRepository -> AdminCommunicationWhatsappTemplatesTemplateEntity -> PostgreSQL (admin_whatsapp_templates).
import { Column, Entity, Unique } from 'typeorm';
import { BaseTenantEntity } from '../../../../../core/entities/base-tenant.entity.js';

export enum AdminWhatsappDispatchMode {
  AUTO_API_SINGLE = 'AUTO_API_SINGLE',
  MANUAL_FREE_WEB = 'MANUAL_FREE_WEB',
}

/**
 * TENANT_DB schema for customizable WhatsApp notification templates.
 */
@Entity('admin_whatsapp_templates')
@Unique('UQ_adm_wa_tpl_gym_key', ['gymId', 'templateKey'])
export class AdminCommunicationWhatsappTemplatesTemplateEntity extends BaseTenantEntity {
  @Column({ name: 'template_key', type: 'varchar', length: 64, comment: 'Template identifier (welcome, fee_reminder, renewal, receipt, notice, absentee, ptp).' })
  declare templateKey: string;

  @Column({ name: 'title', type: 'varchar', length: 120, comment: 'Display title.' })
  declare title: string;

  @Column({ name: 'category', type: 'varchar', length: 64, nullable: true, comment: 'Template category (e.g., Onboarding, Announcements).' })
  declare category: string | null;

  @Column({ name: 'icon', type: 'varchar', length: 16, nullable: true, comment: 'Optional emoji or icon key.' })
  declare icon: string | null;

  @Column({ name: 'body', type: 'text', comment: 'Message body with placeholder tokens.' })
  declare body: string;

  @Column({ name: 'trigger_event', type: 'varchar', length: 120, nullable: true, comment: 'Optional domain event trigger.' })
  declare triggerEvent: string | null;

  @Column({ name: 'dispatch_mode', type: 'enum', enum: AdminWhatsappDispatchMode, default: AdminWhatsappDispatchMode.AUTO_API_SINGLE, comment: 'Dispatch mode.' })
  declare dispatchMode: AdminWhatsappDispatchMode;
}
