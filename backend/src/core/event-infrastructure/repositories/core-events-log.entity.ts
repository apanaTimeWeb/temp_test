// RESPONSIBILITY: MASTER_DB persistence schema for events_log; owned exclusively by platform event-infrastructure.
import { Entity, Column, Unique, Check, Index, ManyToOne, JoinColumn } from 'typeorm';
import { ImmutableBaseEntity } from '@/core/entities/immutable-base.entity.js';

/**
 * MASTER_DB persistence schema for events_log; owned exclusively by platform event-infrastructure.
 * Maps persistence table `events_log`.
 */
@Entity("events_log")
@Unique("UQ_events_log_event_id", ["eventId"])
@Check("CHK_events_log_rule_1", "schema_version>0")
@Index("IDX_events_log_library_id", ["libraryId"])
@Index("IDX_events_log_occurred_at", ["occurredAt"])
@Index("IDX_events_log_created_at", ["createdAt"])
export class CoreEventsLogEntity extends ImmutableBaseEntity {
  @Column({"name":"event_id","type":"uuid","nullable":false,"comment":"Persisted event id value for events_log records."})
  declare eventId: string;

  @Column({"name":"event_type","type":"text","nullable":false,"comment":"Persisted event type value for events_log records."})
  declare eventType: string;

  @Column({"name":"aggregate_type","type":"text","nullable":false,"comment":"Persisted aggregate type value for events_log records."})
  declare aggregateType: string;

  @Column({"name":"aggregate_id","type":"uuid","nullable":false,"comment":"Persisted aggregate id value for events_log records."})
  declare aggregateId: string;

  @Column({"name":"occurred_at","type":"timestamptz","nullable":false,"comment":"Persisted occurred at value for events_log records."})
  declare occurredAt: Date;

  @Column({"name":"library_id","type":"uuid","nullable":true,"comment":"Persisted library id value for events_log records."})
  declare libraryId: string | null;

  @Column({"name":"schema_version","type":"int","nullable":false,"comment":"Persisted schema version value for events_log records."})
  declare schemaVersion: number;

  @Column({"name":"payload","type":"jsonb","nullable":false,"comment":"Persisted payload value for events_log records."})
  declare payload: unknown;

  @ManyToOne("CoreLibrariesEntity", { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "library_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_events_log_libraries_library_id" })
  declare libraryIdRelation: unknown;
}
