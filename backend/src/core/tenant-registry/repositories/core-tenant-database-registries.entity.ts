// RESPONSIBILITY: MASTER_DB persistence schema for tenant_database_registries; owned exclusively by platform tenant-registry.
import { Entity, Column, Unique, Check, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMutableEntity } from '@/core/entities/base-mutable.entity.js';

/**
 * MASTER_DB persistence schema for tenant_database_registries; owned exclusively by platform tenant-registry.
 * Maps persistence table `tenant_database_registries`.
 */
@Entity("tenant_database_registries")
@Unique("UQ_tenant_database_registries_library_id", ["libraryId"])
@Unique("UQ_tenant_database_registries_database_identifier", ["databaseIdentifier"])
@Check("CHK_tenant_database_registries_rule_1", "revision>=0")
@Check("CHK_tenant_database_registries_rule_2", "database_identifier ~ '^[a-z][a-z0-9_]{0,62}$'")
@Check("CHK_tenant_database_registries_rule_3", "status IN ('REQUESTED','PROVISIONING','MIGRATING','VERIFYING','ACTIVE','PROVISIONING_FAILED','MIGRATION_FAILED','SUSPENDED','DELETION_PENDING')")
@Check("CHK_tenant_database_registries_rule_4", "status <> 'ACTIVE' OR (schema_version IS NOT NULL AND verified_at IS NOT NULL)")
@Index("IDX_tenant_database_registries_status", ["status"])
@Index("IDX_tenant_database_registries_created_at", ["createdAt"])
export class CoreTenantDatabaseRegistriesEntity extends BaseMutableEntity {
  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Persisted library id value for tenant_database_registries records."})
  declare libraryId: string;

  @Column({"name":"database_identifier","type":"text","nullable":false,"comment":"Persisted database identifier value for tenant_database_registries records."})
  declare databaseIdentifier: string;

  @Column({"name":"schema_version","type":"text","nullable":true,"comment":"Persisted schema version value for tenant_database_registries records."})
  declare schemaVersion: string | null;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Persisted status value for tenant_database_registries records."})
  declare status: string;

  @Column({"name":"provisioning_attempt_id","type":"uuid","nullable":false,"comment":"Persisted provisioning attempt id value for tenant_database_registries records."})
  declare provisioningAttemptId: string;

  @Column({"name":"backup_policy_ref","type":"text","nullable":true,"comment":"Persisted backup policy ref value for tenant_database_registries records."})
  declare backupPolicyRef: string | null;

  @Column({"name":"verified_at","type":"timestamptz","nullable":true,"comment":"Persisted verified at value for tenant_database_registries records."})
  declare verifiedAt: Date | null;

  @Column({"name":"revision","type":"int","nullable":false,"comment":"Persisted revision value for tenant_database_registries records."})
  declare revision: number;

  @ManyToOne("CoreLibrariesEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "library_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_tenant_database_registries_libraries_library_id" })
  declare libraryIdRelation: unknown;
}
