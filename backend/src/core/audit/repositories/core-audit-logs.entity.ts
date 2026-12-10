// RESPONSIBILITY: MASTER_DB persistence schema for audit_logs; owned exclusively by platform audit.
import { Entity, Column, Index, ManyToOne, JoinColumn } from 'typeorm';
import { ImmutableBaseEntity } from '@/core/entities/immutable-base.entity.js';

/**
 * MASTER_DB persistence schema for audit_logs; owned exclusively by platform audit.
 * Maps persistence table `audit_logs`.
 */
@Entity("audit_logs")
@Index("IDX_audit_logs_actor_id", ["actorId"])
@Index("IDX_audit_logs_library_id", ["libraryId"])
@Index("IDX_audit_logs_occurred_at", ["occurredAt"])
@Index("IDX_audit_logs_created_at", ["createdAt"])
@Index("IDX_audit_logs_operation_occurred", ["operation", "occurredAt"])
@Index("IDX_audit_logs_resource_type_id", ["resourceType", "resourceId"])
@Index("IDX_audit_logs_request_id", ["requestId"])
export class CoreAuditLogsEntity extends ImmutableBaseEntity {
  @Column({"name":"actor_id","type":"uuid","nullable":true,"comment":"Persisted actor id value for audit_logs records."})
  declare actorId: string | null;

  // Nullable for immutable legacy records and non-HTTP contexts; sensitive evidence is opt-in on reads.
  @Column({"name":"actor_role","type":"text","nullable":true,"comment":"Persisted actor role value for audit_logs records."})
  declare actorRole: string | null;

  @Column({"name":"old_value","type":"jsonb","nullable":true,"select":false,"comment":"Persisted old value value for audit_logs records (excluded from default projections)."})
  declare oldValue: unknown | null;

  @Column({"name":"new_value","type":"jsonb","nullable":true,"select":false,"comment":"Persisted new value value for audit_logs records (excluded from default projections)."})
  declare newValue: unknown | null;

  @Column({"name":"ip_address","type":"inet","nullable":true,"select":false,"comment":"Persisted ip address value for audit_logs records (excluded from default projections)."})
  declare ipAddress: string | null;

  @Column({"name":"operation","type":"text","nullable":false,"comment":"Persisted operation value for audit_logs records."})
  declare operation: string;

  @Column({"name":"occurred_at","type":"timestamptz","nullable":false,"comment":"Persisted occurred at value for audit_logs records."})
  declare occurredAt: Date;

  @Column({"name":"outcome","type":"text","nullable":false,"comment":"Persisted outcome value for audit_logs records."})
  declare outcome: string;

  @Column({"name":"resource_type","type":"text","nullable":true,"comment":"Persisted resource type value for audit_logs records."})
  declare resourceType: string | null;

  @Column({"name":"resource_id","type":"text","nullable":true,"comment":"Persisted resource id value for audit_logs records."})
  declare resourceId: string | null;

  @Column({"name":"request_id","type":"uuid","nullable":true,"comment":"Persisted request id value for audit_logs records."})
  declare requestId: string | null;

  @Column({"name":"reason","type":"text","nullable":true,"comment":"Persisted reason value for audit_logs records."})
  declare reason: string | null;

  @Column({"name":"device","type":"text","nullable":true,"comment":"Persisted device value for audit_logs records."})
  declare device: string | null;

  @Column({"name":"detail","type":"text","nullable":true,"comment":"Persisted detail value for audit_logs records."})
  declare detail: string | null;

  @Column({"name":"library_id","type":"uuid","nullable":true,"comment":"Persisted library id value for audit_logs records."})
  declare libraryId: string | null;

  @ManyToOne("CoreUsersEntity", { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "actor_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_audit_logs_users_actor_id" })
  declare actorIdRelation: unknown;

  @ManyToOne("CoreLibrariesEntity", { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "library_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_audit_logs_libraries_library_id" })
  declare libraryIdRelation: unknown;
}
