// RESPONSIBILITY: MASTER_DB persistence schema for outbox_events; owned exclusively by platform event-infrastructure.
import { Entity, Column, Unique, Check, Index } from 'typeorm';
import { BaseMutableEntity } from '../../entities/base-mutable.entity.js';

@Entity("outbox_events")
@Unique("UQ_outbox_events_event_id", ["eventId"])
@Check("CHK_outbox_events_rule_1", "attempt_count>=0")
@Check("CHK_outbox_events_rule_2", "schema_version>0")
@Index("IDX_outbox_events_status", ["status"])
@Index("IDX_outbox_events_created_at", ["createdAt"])
export class CoreOutboxEventsEntity extends BaseMutableEntity {
  @Column({"name":"event_id","type":"uuid","nullable":false})
  declare eventId: string;

  @Column({"name":"event_type","type":"text","nullable":false})
  declare eventType: string;

  @Column({"name":"aggregate_id","type":"uuid","nullable":false})
  declare aggregateId: string;

  @Column({"name":"payload","type":"jsonb","nullable":false})
  declare payload: unknown;

  @Column({"name":"schema_version","type":"int","nullable":false})
  declare schemaVersion: number;

  @Column({"name":"available_at","type":"timestamptz","nullable":false})
  declare availableAt: Date;

  @Column({"name":"published_at","type":"timestamptz","nullable":true})
  declare publishedAt: Date | null;

  @Column({"name":"attempt_count","type":"int","nullable":false})
  declare attemptCount: number;

  @Column({"name":"status","type":"text","nullable":false})
  declare status: string;
}
