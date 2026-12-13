// RESPONSIBILITY: Conditional owner-local persistence; no registration or operational authority.
// FLOW: repositories -> SuperadminNotificationsTemplatesNotificationTemplateEntity -> table superadmin_notifications_notification_templates

import { Entity, Column, Check, Index, ManyToOne, OneToMany, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional owner-local persistence; no registration or operational authority.
 * Maps persistence table `superadmin_notifications_notification_templates`.
 */
@Entity("superadmin_notifications_notification_templates")
@Index("IDX_sa_nt_tpl_0",["category"])
@Index("IDX_sa_nt_tpl_1",["modifiedById"])
@Check("CHK_sa_nt_tpl_category","category IN ('ADMIN_INVITATION','WELCOME_MESSAGE','SUBSCRIPTION_EXPIRY_REMINDER','PAYMENT_REMINDER','FAILED_PAYMENT_NOTIFICATION','BRANCH_CREATION_CONFIRMATION','MAINTENANCE_ALERT','SYSTEM_OUTAGE_NOTIFICATION','SECURITY_ALERT','PRODUCT_ANNOUNCEMENT')")
@Check("CHK_sa_nt_tpl_priority","default_priority IN ('LOW','NORMAL','HIGH','URGENT')")
@Check("CHK_sa_nt_tpl_name","length(btrim(name)) BETWEEN 1 AND 160")
@Check("CHK_sa_nt_tpl_description","length(description) <= 4000")
@Check("CHK_sa_nt_tpl_channels","cardinality(supported_channels) BETWEEN 1 AND 3 AND array_position(supported_channels,NULL) IS NULL AND supported_channels <@ ARRAY['EMAIL','SMS','WHATSAPP']::text[] AND cardinality(supported_channels) = (CASE WHEN 'EMAIL' = ANY(supported_channels) THEN 1 ELSE 0 END) + (CASE WHEN 'SMS' = ANY(supported_channels) THEN 1 ELSE 0 END) + (CASE WHEN 'WHATSAPP' = ANY(supported_channels) THEN 1 ELSE 0 END)")
@Check("CHK_sa_nt_tpl_variables","cardinality(variables) <= 100 AND array_position(variables,NULL) IS NULL")
@Check("CHK_sa_nt_tpl_inactive","active = FALSE")
@Check("CHK_sa_nt_tpl_revision","revision >= 0")
@Check("CHK_sa_nt_tpl_retired","deleted_at IS NULL")
export class SuperadminNotificationsTemplatesNotificationTemplateEntity extends BaseMasterEntity {
  @Column({"name":"category","type":"text","comment":"Persisted category value for superadmin_notifications_notification_templates records."}) declare category: string;
  @Column({"name":"name","type":"text","comment":"Persisted name value for superadmin_notifications_notification_templates records."}) declare name: string;
  @Column({"name":"description","type":"text","comment":"Persisted description value for superadmin_notifications_notification_templates records."}) declare description: string;
  @Column({"name":"default_priority","type":"text","comment":"Persisted default priority value for superadmin_notifications_notification_templates records."}) declare defaultPriority: string;
  @Column({"name":"supported_channels","type":"text","array":true,"comment":"Persisted supported channels value for superadmin_notifications_notification_templates records."}) declare supportedChannels: string[];
  @Column({"name":"variables","type":"text","array":true,"comment":"Persisted variables value for superadmin_notifications_notification_templates records."}) declare variables: string[];
  @Column({"name":"active","type":"boolean","default":false,"comment":"Persisted active value for superadmin_notifications_notification_templates records."}) declare active: boolean;
  @Column({"name":"modified_by_id","type":"uuid","nullable":true,"comment":"Persisted modified by id value for superadmin_notifications_notification_templates records."}) declare modifiedById: string | null;
  @Column({"name":"revision","type":"integer","default":0,"comment":"Persisted revision value for superadmin_notifications_notification_templates records."}) declare revision: number;
  @ManyToOne("CoreUsersEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"modified_by_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_tpl_0"})
  declare relation0: unknown;

  @OneToMany("SuperadminNotificationsTemplatesNotificationTemplateChannelEntity", "relation0")
  declare channels: unknown[];
}
