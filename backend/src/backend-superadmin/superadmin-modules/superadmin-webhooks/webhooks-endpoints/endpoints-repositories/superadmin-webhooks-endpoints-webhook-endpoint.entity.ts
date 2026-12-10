// RESPONSIBILITY: Conditional owner-local metadata; no outbound or retry authority.
// FLOW: repositories -> SuperadminWebhooksEndpointsWebhookEndpointEntity -> table superadmin_webhooks_webhook_endpoints

import { Entity, Column, Check, Index } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional owner-local metadata; no outbound or retry authority.
 * Maps persistence table `superadmin_webhooks_webhook_endpoints`.
 */
@Entity('superadmin_webhooks_webhook_endpoints')
@Index('IDX_sa_wh_endpoint_active', ['isActive', 'createdAt'])
@Check('CHK_sa_wh_endpoint_events',"cardinality(event_names) BETWEEN 1 AND 13 AND array_position(event_names, NULL) IS NULL AND event_names <@ ARRAY['tenant.created','tenant.suspended','branch.created','subscription.renewed','subscription.expired','payment.success','payment.failed','attendance.checkin','attendance.biometric_sync','invoice.generated','invoice.overdue','member.admitted','member.expired']::text[] AND cardinality(event_names) = (CASE WHEN 'tenant.created' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'tenant.suspended' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'branch.created' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'subscription.renewed' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'subscription.expired' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'payment.success' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'payment.failed' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'attendance.checkin' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'attendance.biometric_sync' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'invoice.generated' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'invoice.overdue' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'member.admitted' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'member.expired' = ANY(event_names) THEN 1 ELSE 0 END)")
@Check('CHK_sa_wh_endpoint_url',"length(url) BETWEEN 1 AND 2048 AND url LIKE 'https://%' AND url !~ '[?#@]'")
@Check('CHK_sa_wh_endpoint_description',"length(btrim(description)) BETWEEN 1 AND 512")
@Check('CHK_sa_wh_endpoint_inactive',"is_active = FALSE AND secret_ref IS NULL AND last_delivered_at IS NULL")
@Check('CHK_sa_wh_endpoint_revision',"revision >= 0")
@Check('CHK_sa_wh_endpoint_retention',"deleted_at IS NULL")
export class SuperadminWebhooksEndpointsWebhookEndpointEntity extends BaseMasterEntity {
  @Column({"name":"url","type":"text","select":false,"comment":"Persisted url value for superadmin_webhooks_webhook_endpoints records (excluded from default projections)."}) declare url:string;
  @Column({"name":"description","type":"text","comment":"Persisted description value for superadmin_webhooks_webhook_endpoints records."}) declare description:string;
  @Column({"name":"event_names","type":"text","array":true,"comment":"Persisted event names value for superadmin_webhooks_webhook_endpoints records."}) declare eventNames:string[];
  @Column({"name":"secret_ref","type":"text","nullable":true,"select":false,"comment":"Persisted secret ref value for superadmin_webhooks_webhook_endpoints records (excluded from default projections)."}) declare secretRef:string|null;
  @Column({"name":"is_active","type":"boolean","default":false,"comment":"Persisted is active value for superadmin_webhooks_webhook_endpoints records."}) declare isActive:boolean;
  @Column({"name":"last_delivered_at","type":"timestamptz","nullable":true,"comment":"Persisted last delivered at value for superadmin_webhooks_webhook_endpoints records."}) declare lastDeliveredAt:Date|null;
  @Column({"name":"revision","type":"integer","default":0,"comment":"Persisted revision value for superadmin_webhooks_webhook_endpoints records."}) declare revision:number;
}
