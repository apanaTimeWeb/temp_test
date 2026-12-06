// RESPONSIBILITY: Conditional owner-local metadata; no outbound or retry authority.
import { Entity, Column, Check, Unique, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';
@Entity('superadmin_webhook_deliveries_webhook_deliveries')
@Unique('UQ_sa_wh_delivery',["webhookId","eventId"])
@Check('CHK_sa_wh_delivery_counts',"max_attempts > 0 AND attempt_count BETWEEN 0 AND max_attempts")
@Check('CHK_sa_wh_delivery_code',"status_code IS NULL OR status_code BETWEEN 100 AND 599")
@Check('CHK_sa_wh_delivery_event',"event_name IN ('tenant.created','tenant.suspended','branch.created','subscription.renewed','subscription.expired','payment.success','payment.failed','attendance.checkin','attendance.biometric_sync','invoice.generated','invoice.overdue','member.admitted','member.expired')")
@Check('CHK_sa_wh_delivery_error',"error_code IS NULL OR error_code IN ('TRANSPORT_FAILURE','HTTP_FAILURE','TIMEOUT','POLICY_DENIED')")
@Check('CHK_sa_wh_delivery_time',"(last_attempt_at IS NULL OR last_attempt_at >= created_at) AND (next_retry_at IS NULL OR (last_attempt_at IS NOT NULL AND next_retry_at > last_attempt_at AND attempt_count < max_attempts))")
@Check('CHK_sa_wh_delivery_attempt',"(attempt_count = 0 AND last_attempt_at IS NULL AND status_code IS NULL AND error_code IS NULL) OR (attempt_count > 0 AND last_attempt_at IS NOT NULL)")
@Check('CHK_sa_wh_delivery_revision',"revision >= 0")
@Check('CHK_sa_wh_delivery_retention',"deleted_at IS NULL")
export class SuperadminWebhookDeliveriesRetriesWebhookDeliveryEntity extends BaseMasterEntity {
  @Column({"name":"webhook_id","type":"uuid"}) declare webhookId:string;
  @Column({"name":"event_id","type":"uuid","nullable":true}) declare eventId:string|null;
  @Column({"name":"event_name","type":"text"}) declare eventName:string;
  @Column({"name":"status_code","type":"integer","nullable":true}) declare statusCode:number|null;
  @Column({"name":"error_code","type":"text","nullable":true}) declare errorCode:string|null;
  @Column({"name":"attempt_count","type":"integer","default":0}) declare attemptCount:number;
  @Column({"name":"max_attempts","type":"integer"}) declare maxAttempts:number;
  @Column({"name":"last_attempt_at","type":"timestamptz","nullable":true}) declare lastAttemptAt:Date|null;
  @Column({"name":"next_retry_at","type":"timestamptz","nullable":true}) declare nextRetryAt:Date|null;
  @Column({"name":"revision","type":"integer","default":0}) declare revision:number;
  @ManyToOne('SuperadminWebhooksEndpointsWebhookEndpointEntity',{nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'webhook_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_sa_wh_delivery'})
  declare parent:unknown;
}
