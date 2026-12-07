// RESPONSIBILITY: MASTER_DB persistence schema for audit_logs; owned exclusively by platform audit.
import { Entity, Column, Index, ManyToOne, JoinColumn } from 'typeorm';
import { ImmutableBaseEntity } from '../../entities/immutable-base.entity.js';

@Entity("audit_logs")
@Index("IDX_audit_logs_actor_id", ["actorId"])
@Index("IDX_audit_logs_library_id", ["libraryId"])
@Index("IDX_audit_logs_occurred_at", ["occurredAt"])
@Index("IDX_audit_logs_created_at", ["createdAt"])
export class CoreAuditLogsEntity extends ImmutableBaseEntity {
  @Column({"name":"actor_id","type":"uuid","nullable":true})
  declare actorId: string | null;

  // Nullable for immutable legacy records and non-HTTP contexts; sensitive evidence is opt-in on reads.
  @Column({"name":"actor_role","type":"text","nullable":true})
  declare actorRole: string | null;

  @Column({"name":"old_value","type":"jsonb","nullable":true,"select":false})
  declare oldValue: unknown | null;

  @Column({"name":"new_value","type":"jsonb","nullable":true,"select":false})
  declare newValue: unknown | null;

  @Column({"name":"ip_address","type":"inet","nullable":true,"select":false})
  declare ipAddress: string | null;

  @Column({"name":"operation","type":"text","nullable":false})
  declare operation: string;

  @Column({"name":"occurred_at","type":"timestamptz","nullable":false})
  declare occurredAt: Date;

  @Column({"name":"outcome","type":"text","nullable":false})
  declare outcome: string;

  @Column({"name":"resource_type","type":"text","nullable":true})
  declare resourceType: string | null;

  @Column({"name":"resource_id","type":"text","nullable":true})
  declare resourceId: string | null;

  @Column({"name":"request_id","type":"uuid","nullable":true})
  declare requestId: string | null;

  @Column({"name":"reason","type":"text","nullable":true})
  declare reason: string | null;

  @Column({"name":"device","type":"text","nullable":true})
  declare device: string | null;

  @Column({"name":"detail","type":"text","nullable":true})
  declare detail: string | null;

  @Column({"name":"library_id","type":"uuid","nullable":true})
  declare libraryId: string | null;

  @ManyToOne("CoreUsersEntity", { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "actor_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_audit_logs_users_actor_id" })
  declare actorIdRelation: unknown;

  @ManyToOne("CoreLibrariesEntity", { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "library_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_audit_logs_libraries_library_id" })
  declare libraryIdRelation: unknown;
}
