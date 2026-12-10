// RESPONSIBILITY: Unregistered persistence candidate only; no audience, dispatch, logging or access authority.
import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';
import { ImmutableBaseEntity } from '@/core/entities/immutable-base.entity.js';

export enum CoreObservabilityIntegrationDiagnosticEventDirection {INBOUND="INBOUND", OUTBOUND="OUTBOUND"}
export enum CoreObservabilityIntegrationDiagnosticEventMethod {GET="GET", POST="POST", PUT="PUT", PATCH="PATCH", DELETE="DELETE", HEAD="HEAD", OPTIONS="OPTIONS"}
/**
 * Unregistered persistence candidate only; no audience, dispatch, logging or access authority.
 * Maps persistence table `integration_diagnostic_events`.
 */
@Entity("integration_diagnostic_events")
@Check("CHK_integration_diag_direction", "direction IN ('INBOUND','OUTBOUND')")
@Check("CHK_integration_diag_method", "method IN ('GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS')")
@Check("CHK_integration_diag_route", "length(route_template) BETWEEN 1 AND 200 AND route_template ~ '^/[A-Za-z0-9_/:{}.-]*$'")
@Check("CHK_integration_diag_status", "status_code IS NULL OR status_code BETWEEN 100 AND 599")
@Check("CHK_integration_diag_latency", "latency_ms IS NULL OR latency_ms >= 0")
@Index("IDX_integration_diag_provider", ["providerId"])
@Index("IDX_integration_diag_time", ["occurredAt"])
@Index("IDX_integration_diag_request", ["requestId"])
export class CoreObservabilityIntegrationDiagnosticEventEntity extends ImmutableBaseEntity {
  @Column({"name":"provider_id","type":"uuid","nullable":true,"comment":"Persisted provider id value for integration_diagnostic_events records."}) declare providerId: string | null;
  @ManyToOne("SuperadminIntegrationsProvidersProviderEntity", {nullable:true,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"provider_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_integration_diag_provider_id"})
  declare providerIdRelation: unknown;
  @Column({"name":"occurred_at","type":"timestamptz","nullable":false,"comment":"Persisted occurred at value for integration_diagnostic_events records."}) declare occurredAt: Date;
  @Column({"name":"direction","type":"text","nullable":false,"comment":"Persisted direction value for integration_diagnostic_events records."}) declare direction: CoreObservabilityIntegrationDiagnosticEventDirection;
  @Column({"name":"method","type":"text","nullable":false,"comment":"Persisted method value for integration_diagnostic_events records."}) declare method: CoreObservabilityIntegrationDiagnosticEventMethod;
  @Column({"name":"route_template","type":"text","nullable":false,"comment":"Persisted route template value for integration_diagnostic_events records."}) declare routeTemplate: string;
  @Column({"name":"status_code","type":"integer","nullable":true,"comment":"Persisted status code value for integration_diagnostic_events records."}) declare statusCode: number | null;
  @Column({"name":"latency_ms","type":"integer","nullable":true,"comment":"Persisted latency ms value for integration_diagnostic_events records."}) declare latencyMs: number | null;
  @Column({"name":"request_id","type":"uuid","nullable":true,"comment":"Persisted request id value for integration_diagnostic_events records."}) declare requestId: string | null;
}
