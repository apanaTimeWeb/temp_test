// RESPONSIBILITY: Conditional owner-local persistence; no registration or operational authority.
import { Entity, Column, Check, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';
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
  @Column({"name":"category","type":"text"}) declare category: string;
  @Column({"name":"name","type":"text"}) declare name: string;
  @Column({"name":"description","type":"text"}) declare description: string;
  @Column({"name":"default_priority","type":"text"}) declare defaultPriority: string;
  @Column({"name":"supported_channels","type":"text","array":true}) declare supportedChannels: string[];
  @Column({"name":"variables","type":"text","array":true}) declare variables: string[];
  @Column({"name":"active","type":"boolean","default":false}) declare active: boolean;
  @Column({"name":"modified_by_id","type":"uuid","nullable":true}) declare modifiedById: string | null;
  @Column({"name":"revision","type":"integer","default":0}) declare revision: number;
  @ManyToOne("CoreUsersEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"modified_by_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_tpl_0"})
  declare relation0: unknown;
}
