// RESPONSIBILITY: Conditional owner-local persistence; no registration or operational authority.
// FLOW: repositories -> SuperadminNotificationsDeliveryLogsNotificationDeliveryAttemptEntity -> table superadmin_notifications_notification_delivery_attempts

import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';

import { ImmutableBaseEntity } from '@/core/entities/immutable-base.entity.js';

/**
 * Conditional owner-local persistence; no registration or operational authority.
 * Maps persistence table `superadmin_notifications_notification_delivery_attempts`.
 */
@Entity("superadmin_notifications_notification_delivery_attempts")
@Index("IDX_sa_nt_attempt_0",["attemptedAt"])
@Index("IDX_sa_nt_attempt_status_time",["status","attemptedAt"])
@Unique("UQ_sa_nt_attempt_0",["notificationId","channel","attemptNumber"])
@Check("CHK_sa_nt_attempt_channel","channel IN ('EMAIL','SMS','WHATSAPP')")
@Check("CHK_sa_nt_attempt_number","attempt_number > 0")
@Check("CHK_sa_nt_attempt_status","status IN ('DELIVERED','SENT','FAILED','BOUNCED')")
@Check("CHK_sa_nt_attempt_time","attempted_at <= created_at")
@Check("CHK_sa_nt_attempt_failure","(failure_code IS NULL OR failure_code IN ('TRANSPORT_FAILURE','PROVIDER_FAILURE','POLICY_DENIED','TIMEOUT')) AND (failure_code IS NULL OR status IN ('FAILED','BOUNCED'))")
@Check("CHK_sa_nt_attempt_custody","provider_reference IS NULL AND cost_minor IS NULL AND currency IS NULL")
export class SuperadminNotificationsDeliveryLogsNotificationDeliveryAttemptEntity extends ImmutableBaseEntity {
  @Column({"name":"notification_id","type":"uuid","comment":"Persisted notification id value for superadmin_notifications_notification_delivery_attempts records."}) declare notificationId: string;
  @Column({"name":"channel","type":"text","comment":"Persisted channel value for superadmin_notifications_notification_delivery_attempts records."}) declare channel: string;
  @Column({"name":"attempt_number","type":"integer","comment":"Persisted attempt number value for superadmin_notifications_notification_delivery_attempts records."}) declare attemptNumber: number;
  @Column({"name":"attempted_at","type":"timestamptz","comment":"Persisted attempted at value for superadmin_notifications_notification_delivery_attempts records."}) declare attemptedAt: Date;
  @Column({"name":"status","type":"text","comment":"Persisted status value for superadmin_notifications_notification_delivery_attempts records."}) declare status: string;
  @Column({"name":"failure_code","type":"text","nullable":true,"comment":"Persisted failure code value for superadmin_notifications_notification_delivery_attempts records."}) declare failureCode: string | null;
  @Column({"name":"provider_reference","type":"text","nullable":true,"select":false,"comment":"Persisted provider reference value for superadmin_notifications_notification_delivery_attempts records (excluded from default projections)."}) declare providerReference: string | null;
  @Column({"name":"cost_minor","type":"bigint","nullable":true,"comment":"Persisted cost minor value for superadmin_notifications_notification_delivery_attempts records."}) declare costMinor: string | null;
  @Column({"name":"currency","type":"char","length":3,"nullable":true,"comment":"Persisted currency value for superadmin_notifications_notification_delivery_attempts records."}) declare currency: string | null;
  @ManyToOne("SuperadminNotificationsOverviewDispatchNotificationEntity",{"nullable":false,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"notification_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_attempt_0"})
  declare relation0: unknown;
}
