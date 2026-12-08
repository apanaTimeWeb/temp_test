// RESPONSIBILITY: MASTER_DB persistence schema for tenant_provisioning_attempts; owned exclusively by platform tenant-registry.
import { Entity, Column, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';
import { ImmutableBaseEntity } from '@/core/entities/immutable-base.entity.js';

/**
 * MASTER_DB persistence schema for tenant_provisioning_attempts; owned exclusively by platform tenant-registry.
 * Maps persistence table `tenant_provisioning_attempts`.
 */
@Entity("tenant_provisioning_attempts")
@Unique("UQ_tenant_provisioning_attempts_attempt_id_stage_occurred_at", ["attemptId","stage","occurredAt"])
@Index("IDX_tenant_provisioning_attempts_library_id", ["libraryId"])
@Index("IDX_tenant_provisioning_attempts_status", ["status"])
@Index("IDX_tenant_provisioning_attempts_occurred_at", ["occurredAt"])
@Index("IDX_tenant_provisioning_attempts_created_at", ["createdAt"])
export class CoreTenantProvisioningAttemptsEntity extends ImmutableBaseEntity {
  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Persisted library id value for tenant_provisioning_attempts records."})
  declare libraryId: string;

  @Column({"name":"attempt_id","type":"uuid","nullable":false,"comment":"Persisted attempt id value for tenant_provisioning_attempts records."})
  declare attemptId: string;

  @Column({"name":"stage","type":"text","nullable":false,"comment":"Persisted stage value for tenant_provisioning_attempts records."})
  declare stage: string;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Persisted status value for tenant_provisioning_attempts records."})
  declare status: string;

  @Column({"name":"occurred_at","type":"timestamptz","nullable":false,"comment":"Persisted occurred at value for tenant_provisioning_attempts records."})
  declare occurredAt: Date;

  @Column({"name":"error_code","type":"text","nullable":true,"comment":"Persisted error code value for tenant_provisioning_attempts records."})
  declare errorCode: string | null;

  @ManyToOne("CoreLibrariesEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "library_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_tenant_provisioning_attempts_libraries_library_id" })
  declare libraryIdRelation: unknown;
}
