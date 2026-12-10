// RESPONSIBILITY: Conditional owner-local metadata; no outbound or retry authority.
// FLOW: repositories -> SuperadminWebhookDeliveriesRetriesWebhookDeliveryEntity -> table superadmin_webhook_deliveries_webhook_deliveries

import { Entity, Column, Check, Index, Unique, ManyToOne, OneToMany, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional owner-local metadata; no outbound or retry authority.
 * Maps persistence table `superadmin_webhook_deliveries_webhook_deliveries`.
 */
@Entity('superadmin_webhook_deliveries_webhook_deliveries')
@Unique('UQ_sa_wh_delivery',["webhookId","eventId"])
@Index('IDX_sa_wh_delivery_webhook_time',["webhookId","createdAt"])
@Index('IDX_sa_wh_delivery_next_retry',["nextRetryAt"])
@Check('CHK_sa_wh_delivery_counts',"max_attempts > 0 AND attempt_count BETWEEN 0 AND max_attempts")
@Check('CHK_sa_wh_delivery_code',"status_code IS NULL OR status_code BETWEEN 100 AND 599")
@Check('CHK_sa_wh_delivery_event',"event_name IN ('tenant.created','tenant.suspended','branch.created','subscription.renewed','subscription.expired','payment.success','payment.failed','attendance.checkin','attendance.biometric_sync','invoice.generated','invoice.overdue','member.admitted','member.expired')")
@Check('CHK_sa_wh_delivery_error',"error_code IS NULL OR error_code IN ('TRANSPORT_FAILURE','HTTP_FAILURE','TIMEOUT','POLICY_DENIED')")
@Check('CHK_sa_wh_delivery_time',"(last_attempt_at IS NULL OR last_attempt_at >= created_at) AND (next_retry_at IS NULL OR (last_attempt_at IS NOT NULL AND next_retry_at > last_attempt_at AND attempt_count < max_attempts))")
@Check('CHK_sa_wh_delivery_attempt',"(attempt_count = 0 AND last_attempt_at IS NULL AND status_code IS NULL AND error_code IS NULL) OR (attempt_count > 0 AND last_attempt_at IS NOT NULL)")
@Check('CHK_sa_wh_delivery_revision',"revision >= 0")
@Check('CHK_sa_wh_delivery_retention',"deleted_at IS NULL")
export class SuperadminWebhookDeliveriesRetriesWebhookDeliveryEntity extends BaseMasterEntity {
  @Column({"name":"webhook_id","type":"uuid","comment":"Persisted webhook id value for superadmin_webhook_deliveries_webhook_deliveries records."}) declare webhookId:string;
  @Column({"name":"event_id","type":"uuid","nullable":true,"comment":"Persisted event id value for superadmin_webhook_deliveries_webhook_deliveries records."}) declare eventId:string|null;
  @Column({"name":"event_name","type":"text","comment":"Persisted event name value for superadmin_webhook_deliveries_webhook_deliveries records."}) declare eventName:string;
  @Column({"name":"status_code","type":"integer","nullable":true,"comment":"Persisted status code value for superadmin_webhook_deliveries_webhook_deliveries records."}) declare statusCode:number|null;
  @Column({"name":"error_code","type":"text","nullable":true,"comment":"Persisted error code value for superadmin_webhook_deliveries_webhook_deliveries records."}) declare errorCode:string|null;
  @Column({"name":"attempt_count","type":"integer","default":0,"comment":"Persisted attempt count value for superadmin_webhook_deliveries_webhook_deliveries records."}) declare attemptCount:number;
  @Column({"name":"max_attempts","type":"integer","comment":"Persisted max attempts value for superadmin_webhook_deliveries_webhook_deliveries records."}) declare maxAttempts:number;
  @Column({"name":"last_attempt_at","type":"timestamptz","nullable":true,"comment":"Persisted last attempt at value for superadmin_webhook_deliveries_webhook_deliveries records."}) declare lastAttemptAt:Date|null;
  @Column({"name":"next_retry_at","type":"timestamptz","nullable":true,"comment":"Persisted next retry at value for superadmin_webhook_deliveries_webhook_deliveries records."}) declare nextRetryAt:Date|null;
  @Column({"name":"revision","type":"integer","default":0,"comment":"Persisted revision value for superadmin_webhook_deliveries_webhook_deliveries records."}) declare revision:number;
  @ManyToOne('SuperadminWebhooksEndpointsWebhookEndpointEntity',{nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'webhook_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_sa_wh_delivery'})
  declare parent:unknown;

  @OneToMany('SuperadminWebhookDeliveriesRetriesWebhookDeliveryAttemptEntity', 'parent')
  declare attempts: unknown[];
}
