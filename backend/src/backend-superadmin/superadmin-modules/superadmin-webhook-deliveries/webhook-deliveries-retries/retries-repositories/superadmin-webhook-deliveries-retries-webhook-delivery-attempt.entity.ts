// RESPONSIBILITY: Conditional owner-local metadata; no outbound or retry authority.
// FLOW: repositories -> SuperadminWebhookDeliveriesRetriesWebhookDeliveryAttemptEntity -> table superadmin_webhook_deliveries_webhook_delivery_attempts

import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';

import { ImmutableBaseEntity } from '@/core/entities/immutable-base.entity.js';

/**
 * Conditional owner-local metadata; no outbound or retry authority.
 * Maps persistence table `superadmin_webhook_deliveries_webhook_delivery_attempts`.
 */
@Entity('superadmin_webhook_deliveries_webhook_delivery_attempts')
@Unique('UQ_sa_wh_attempt',["deliveryId","attemptNumber"])
@Index('IDX_sa_wh_attempt_delivery_time',["deliveryId","attemptedAt"])
@Check('CHK_sa_wh_attempt_number',"attempt_number > 0")
@Check('CHK_sa_wh_attempt_code',"status_code IS NULL OR status_code BETWEEN 100 AND 599")
@Check('CHK_sa_wh_attempt_error',"error_code IS NULL OR error_code IN ('TRANSPORT_FAILURE','HTTP_FAILURE','TIMEOUT','POLICY_DENIED')")
@Check('CHK_sa_wh_attempt_time',"attempted_at <= created_at")
export class SuperadminWebhookDeliveriesRetriesWebhookDeliveryAttemptEntity extends ImmutableBaseEntity {
  @Column({"name":"delivery_id","type":"uuid","comment":"Persisted delivery id value for superadmin_webhook_deliveries_webhook_delivery_attempts records."}) declare deliveryId:string;
  @Column({"name":"attempt_number","type":"integer","comment":"Persisted attempt number value for superadmin_webhook_deliveries_webhook_delivery_attempts records."}) declare attemptNumber:number;
  @Column({"name":"attempted_at","type":"timestamptz","comment":"Persisted attempted at value for superadmin_webhook_deliveries_webhook_delivery_attempts records."}) declare attemptedAt:Date;
  @Column({"name":"status_code","type":"integer","nullable":true,"comment":"Persisted status code value for superadmin_webhook_deliveries_webhook_delivery_attempts records."}) declare statusCode:number|null;
  @Column({"name":"error_code","type":"text","nullable":true,"comment":"Persisted error code value for superadmin_webhook_deliveries_webhook_delivery_attempts records."}) declare errorCode:string|null;
  @ManyToOne('SuperadminWebhookDeliveriesRetriesWebhookDeliveryEntity',{nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'delivery_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_sa_wh_attempt'})
  declare parent:unknown;
}
