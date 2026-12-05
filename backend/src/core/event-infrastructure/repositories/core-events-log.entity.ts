// RESPONSIBILITY: MASTER_DB persistence schema for events_log; owned exclusively by platform event-infrastructure.
import { Entity, Column, Unique, Check, Index, ManyToOne, JoinColumn } from 'typeorm';
import { ImmutableBaseEntity } from '../../entities/immutable-base.entity.js';

@Entity("events_log")
@Unique("UQ_events_log_event_id", ["eventId"])
@Check("CHK_events_log_rule_1", "schema_version>0")
@Index("IDX_events_log_library_id", ["libraryId"])
@Index("IDX_events_log_occurred_at", ["occurredAt"])
@Index("IDX_events_log_created_at", ["createdAt"])
export class CoreEventsLogEntity extends ImmutableBaseEntity {
  @Column({"name":"event_id","type":"uuid","nullable":false})
  declare eventId: string;

  @Column({"name":"event_type","type":"text","nullable":false})
  declare eventType: string;

  @Column({"name":"aggregate_type","type":"text","nullable":false})
  declare aggregateType: string;

  @Column({"name":"aggregate_id","type":"uuid","nullable":false})
  declare aggregateId: string;

  @Column({"name":"occurred_at","type":"timestamptz","nullable":false})
  declare occurredAt: Date;

  @Column({"name":"library_id","type":"uuid","nullable":true})
  declare libraryId: string | null;

  @Column({"name":"schema_version","type":"int","nullable":false})
  declare schemaVersion: number;

  @Column({"name":"payload","type":"jsonb","nullable":false})
  declare payload: unknown;

  @ManyToOne("CoreLibrariesEntity", { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "library_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_events_log_libraries_library_id" })
  declare libraryIdRelation: unknown;
}
