// RESPONSIBILITY: ORM entity SuperadminApiAccessKeysApiKeyEntity mapped to table superadmin_api_access_api_keys for api-access-keys; persistence-only shape (Rule 89).
// FLOW: repositories -> SuperadminApiAccessKeysApiKeyEntity -> table superadmin_api_access_api_keys

// Conditional MASTER_DB candidate; no active credential issuance or authentication.

import { Entity, Column, Check, Index, Unique, ManyToOne, OneToMany, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional MASTER_DB candidate; no active credential issuance or authentication.
 * Maps persistence table `superadmin_api_access_api_keys`.
 */
@Entity('superadmin_api_access_api_keys')
@Unique('UQ_sa_api_key_hash', ['keyHash'])
@Unique('UQ_sa_api_key_rotation', ['rotatedFromId'])
@Index('IDX_sa_api_key_prefix', ['keyPrefix'])
@Index('IDX_sa_api_key_status', ['status'])
@Check('CHK_sa_api_key_name', 'length(btrim(name)) BETWEEN 1 AND 128')
@Check('CHK_sa_api_key_prefix', "key_prefix ~ '^pk_v1_[A-Za-z0-9_-]{6}$'")
@Check('CHK_sa_api_key_hash', "key_hash ~ '^[0-9a-f]{64}$'")
@Check('CHK_sa_api_key_role', 'length(btrim(role_scope)) BETWEEN 1 AND 128')
@Check('CHK_sa_api_key_status', "status IN ('active','revoked','expiring_soon')")
@Check('CHK_sa_api_key_revoked', "(status = 'revoked') = (revoked_at IS NOT NULL)")
@Check('CHK_sa_api_key_expiry', "(status <> 'expiring_soon' OR expires_at IS NOT NULL) AND (expires_at IS NULL OR expires_at > created_at)")
@Check('CHK_sa_api_key_times', '(last_used_at IS NULL OR last_used_at >= created_at) AND (revoked_at IS NULL OR revoked_at >= created_at)')
@Check('CHK_sa_api_key_ips', 'cardinality(ip_allowlist) <= 128 AND array_position(ip_allowlist, NULL) IS NULL')
@Check('CHK_sa_api_key_rate', 'rate_limit_rpm IS NULL OR rate_limit_rpm > 0')
@Check('CHK_sa_api_key_rotation', 'rotated_from_id IS NULL OR rotated_from_id <> id')
@Check('CHK_sa_api_key_revision', 'revision >= 0')
@Check('CHK_sa_api_key_retention', 'deleted_at IS NULL')
export class SuperadminApiAccessKeysApiKeyEntity extends BaseMasterEntity {
  @Column({name:'name',type:'text',comment:"Persisted name value for superadmin_api_access_api_keys records."}) declare name: string;
  @Column({name:'key_prefix',type:'text',comment:"Persisted key prefix value for superadmin_api_access_api_keys records."}) declare keyPrefix: string;
  @Column({name:'key_hash',type:'char',length:64,select:false,comment:"Persisted key hash value for superadmin_api_access_api_keys records (excluded from default projections)."}) declare keyHash: string;
  @Column({name:'role_scope',type:'text',comment:"Persisted role scope value for superadmin_api_access_api_keys records."}) declare roleScope: string;
  @Column({name:'status',type:'text',comment:"Persisted status value for superadmin_api_access_api_keys records."}) declare status: string;
  @Column({name:'last_used_at',type:'timestamptz',nullable:true,comment:"Persisted last used at value for superadmin_api_access_api_keys records."}) declare lastUsedAt: Date | null;
  @Column({name:'ip_allowlist',type:'cidr',array:true,default:()=>"'{}'::cidr[]",comment:"Persisted ip allowlist value for superadmin_api_access_api_keys records."}) declare ipAllowlist: string[];
  @Column({name:'rate_limit_rpm',type:'integer',nullable:true,comment:"Persisted rate limit rpm value for superadmin_api_access_api_keys records."}) declare rateLimitRpm: number | null;
  @Column({name:'rotated_from_id',type:'uuid',nullable:true,comment:"Persisted rotated from id value for superadmin_api_access_api_keys records."}) declare rotatedFromId: string | null;
  @Column({name:'revoked_at',type:'timestamptz',nullable:true,comment:"Persisted revoked at value for superadmin_api_access_api_keys records."}) declare revokedAt: Date | null;
  @Column({name:'expires_at',type:'timestamptz',nullable:true,comment:"Persisted expires at value for superadmin_api_access_api_keys records."}) declare expiresAt: Date | null;
  @Column({name:'revision',type:'integer',default:0,comment:"Persisted revision value for superadmin_api_access_api_keys records."}) declare revision: number;
  @ManyToOne('SuperadminApiAccessKeysApiKeyEntity',{nullable:true,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'rotated_from_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_sa_api_key_rotation'})
  declare predecessor: unknown;

  @OneToMany('SuperadminApiAccessKeysApiKeyEntity', 'predecessor')
  declare rotatedSuccessors: unknown[];
}
