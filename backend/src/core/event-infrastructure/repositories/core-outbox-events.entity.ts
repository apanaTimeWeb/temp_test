// RESPONSIBILITY: MASTER_DB persistence schema for outbox_events; owned exclusively by platform event-infrastructure.
import { Entity, Column, Unique, Check, Index } from 'typeorm';
import { BaseMutableEntity } from '@/core/entities/base-mutable.entity.js';

/**
 * MASTER_DB persistence schema for outbox_events; owned exclusively by platform event-infrastructure.
 * Maps persistence table `outbox_events`.
 */
@Entity("outbox_events")
@Unique("UQ_outbox_events_event_id", ["eventId"])
@Check("CHK_outbox_events_rule_1", "attempt_count>=0")
@Check("CHK_outbox_events_rule_2", "schema_version>0")
@Index("IDX_outbox_events_status", ["status"])
@Index("IDX_outbox_events_created_at", ["createdAt"])
@Index("IDX_outbox_events_status_available", ["status", "availableAt"])
export class CoreOutboxEventsEntity extends BaseMutableEntity {
  @Column({"name":"event_id","type":"uuid","nullable":false,"comment":"Persisted event id value for outbox_events records."})
  declare eventId: string;

  @Column({"name":"event_type","type":"text","nullable":false,"comment":"Persisted event type value for outbox_events records."})
  declare eventType: string;

  @Column({"name":"aggregate_id","type":"uuid","nullable":false,"comment":"Persisted aggregate id value for outbox_events records."})
  declare aggregateId: string;

  @Column({"name":"payload","type":"jsonb","nullable":false,"comment":"Persisted payload value for outbox_events records."})
  declare payload: unknown;

  @Column({"name":"schema_version","type":"int","nullable":false,"comment":"Persisted schema version value for outbox_events records."})
  declare schemaVersion: number;

  @Column({"name":"available_at","type":"timestamptz","nullable":false,"comment":"Persisted available at value for outbox_events records."})
  declare availableAt: Date;

  @Column({"name":"published_at","type":"timestamptz","nullable":true,"comment":"Persisted published at value for outbox_events records."})
  declare publishedAt: Date | null;

  @Column({"name":"attempt_count","type":"int","nullable":false,"comment":"Persisted attempt count value for outbox_events records."})
  declare attemptCount: number;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Persisted status value for outbox_events records."})
  declare status: string;
}
