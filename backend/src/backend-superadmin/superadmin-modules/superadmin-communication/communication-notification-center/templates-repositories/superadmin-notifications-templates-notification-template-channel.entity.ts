// RESPONSIBILITY: Conditional owner-local persistence; no registration or operational authority.
// FLOW: repositories -> SuperadminNotificationsTemplatesNotificationTemplateChannelEntity -> table superadmin_notifications_notification_template_channels

import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional owner-local persistence; no registration or operational authority.
 * Maps persistence table `superadmin_notifications_notification_template_channels`.
 */
@Entity("superadmin_notifications_notification_template_channels")
@Index("IDX_sa_nt_variant_0",["channel"])
@Unique("UQ_sa_nt_variant_0",["templateId","channel"])
@Check("CHK_sa_nt_variant_channel","channel IN ('EMAIL','SMS','WHATSAPP')")
@Check("CHK_sa_nt_variant_subject","(subject IS NULL OR (channel = 'EMAIL' AND length(btrim(subject)) BETWEEN 1 AND 300))")
@Check("CHK_sa_nt_variant_body","length(btrim(body)) BETWEEN 1 AND 20000")
@Check("CHK_sa_nt_variant_inactive","enabled = FALSE AND provider_template_id IS NULL AND provider_template_status IS NULL")
@Check("CHK_sa_nt_variant_revision","revision >= 0")
@Check("CHK_sa_nt_variant_retired","deleted_at IS NULL")
export class SuperadminNotificationsTemplatesNotificationTemplateChannelEntity extends BaseMasterEntity {
  @Column({"name":"template_id","type":"uuid","comment":"Persisted template id value for superadmin_notifications_notification_template_channels records."}) declare templateId: string;
  @Column({"name":"channel","type":"text","comment":"Persisted channel value for superadmin_notifications_notification_template_channels records."}) declare channel: string;
  @Column({"name":"enabled","type":"boolean","default":false,"comment":"Persisted enabled value for superadmin_notifications_notification_template_channels records."}) declare enabled: boolean;
  @Column({"name":"subject","type":"text","nullable":true,"select":false,"comment":"Persisted subject value for superadmin_notifications_notification_template_channels records (excluded from default projections)."}) declare subject: string | null;
  @Column({"name":"body","type":"text","select":false,"comment":"Persisted body value for superadmin_notifications_notification_template_channels records (excluded from default projections)."}) declare body: string;
  @Column({"name":"provider_template_id","type":"text","nullable":true,"select":false,"comment":"Persisted provider template id value for superadmin_notifications_notification_template_channels records (excluded from default projections)."}) declare providerTemplateId: string | null;
  @Column({"name":"provider_template_status","type":"text","nullable":true,"comment":"Persisted provider template status value for superadmin_notifications_notification_template_channels records."}) declare providerTemplateStatus: string | null;
  @Column({"name":"revision","type":"integer","default":0,"comment":"Persisted revision value for superadmin_notifications_notification_template_channels records."}) declare revision: number;
  @ManyToOne("SuperadminNotificationsTemplatesNotificationTemplateEntity",{"nullable":false,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"template_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_variant_0"})
  declare relation0: unknown;
}
