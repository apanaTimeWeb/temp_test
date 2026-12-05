// RESPONSIBILITY: MASTER_DB persistence schema for idempotency_keys; owned exclusively by platform idempotency.
import { Entity, Column, Unique, Check, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMutableEntity } from '../../entities/base-mutable.entity.js';

@Entity("idempotency_keys")
@Unique("UQ_idempotency_keys_actor_id_tenant_scope_key_endpoint_20d0c7d3", ["actorId","tenantScopeKey","endpointKey","idempotencyKey"])
@Check("CHK_idempotency_keys_rule_1", "response_status IS NULL OR response_status BETWEEN 100 AND 599")
@Check("CHK_idempotency_keys_rule_2", "request_fingerprint ~ '^[0-9a-f]{64}$'")
@Check("CHK_idempotency_keys_rule_3", "length(btrim(tenant_scope_key)) > 0")
@Check("CHK_idempotency_keys_rule_4", "length(btrim(endpoint_key)) > 0")
@Index("IDX_idempotency_keys_actor_id", ["actorId"])
export class CoreIdempotencyKeysEntity extends BaseMutableEntity {
  @Column({"name":"actor_id","type":"uuid","nullable":false})
  declare actorId: string;

  @Column({"name":"tenant_scope_key","type":"text","nullable":false})
  declare tenantScopeKey: string;

  @Column({"name":"endpoint_key","type":"text","nullable":false})
  declare endpointKey: string;

  @Column({"name":"idempotency_key","type":"uuid","nullable":false})
  declare idempotencyKey: string;

  @Column({"name":"request_fingerprint","type":"char","nullable":false,"length":64})
  declare requestFingerprint: string;

  @Column({"name":"status","type":"text","nullable":false})
  declare status: string;

  @Column({"name":"response_status","type":"int","nullable":true})
  declare responseStatus: number | null;

  @Column({"name":"response_payload","type":"jsonb","nullable":true,"select":false})
  declare responsePayload: unknown | null;

  @Column({"name":"expires_at","type":"timestamptz","nullable":true})
  declare expiresAt: Date | null;

  @ManyToOne("CoreUsersEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "actor_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_idempotency_keys_users_actor_id" })
  declare actorIdRelation: unknown;
}
