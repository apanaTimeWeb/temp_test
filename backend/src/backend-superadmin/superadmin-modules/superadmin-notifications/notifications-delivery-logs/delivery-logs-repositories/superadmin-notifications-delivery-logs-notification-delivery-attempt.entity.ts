// RESPONSIBILITY: Conditional owner-local persistence; no registration or operational authority.
import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';
import { ImmutableBaseEntity } from '../../../../../core/entities/immutable-base.entity.js';
@Entity("superadmin_notifications_notification_delivery_attempts")
@Index("IDX_sa_nt_attempt_0",["attemptedAt"])
@Unique("UQ_sa_nt_attempt_0",["notificationId","channel","attemptNumber"])
@Check("CHK_sa_nt_attempt_channel","channel IN ('EMAIL','SMS','WHATSAPP')")
@Check("CHK_sa_nt_attempt_number","attempt_number > 0")
@Check("CHK_sa_nt_attempt_status","status IN ('DELIVERED','SENT','FAILED','BOUNCED')")
@Check("CHK_sa_nt_attempt_time","attempted_at <= created_at")
@Check("CHK_sa_nt_attempt_failure","(failure_code IS NULL OR failure_code IN ('TRANSPORT_FAILURE','PROVIDER_FAILURE','POLICY_DENIED','TIMEOUT')) AND (failure_code IS NULL OR status IN ('FAILED','BOUNCED'))")
@Check("CHK_sa_nt_attempt_custody","provider_reference IS NULL AND cost_minor IS NULL AND currency IS NULL")
export class SuperadminNotificationsDeliveryLogsNotificationDeliveryAttemptEntity extends ImmutableBaseEntity {
  @Column({"name":"notification_id","type":"uuid"}) declare notificationId: string;
  @Column({"name":"channel","type":"text"}) declare channel: string;
  @Column({"name":"attempt_number","type":"integer"}) declare attemptNumber: number;
  @Column({"name":"attempted_at","type":"timestamptz"}) declare attemptedAt: Date;
  @Column({"name":"status","type":"text"}) declare status: string;
  @Column({"name":"failure_code","type":"text","nullable":true}) declare failureCode: string | null;
  @Column({"name":"provider_reference","type":"text","nullable":true,"select":false}) declare providerReference: string | null;
  @Column({"name":"cost_minor","type":"bigint","nullable":true}) declare costMinor: string | null;
  @Column({"name":"currency","type":"char","length":3,"nullable":true}) declare currency: string | null;
  @ManyToOne("SuperadminNotificationsOverviewDispatchNotificationEntity",{"nullable":false,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"notification_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_attempt_0"})
  declare relation0: unknown;
}
