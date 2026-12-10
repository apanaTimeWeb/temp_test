// RESPONSIBILITY: Conditional MASTER_DB security persistence; not live enforcement.
// FLOW: repositories -> SuperadminSecurityPasswordPolicyPasswordPolicyEntity -> table superadmin_security_password_policies

// One platform singleton. API declares upper/symbol/minLength/expiryDays; requireNumbers UI state is not in network DTO, NULL is unresolved, not false. UI range is not an approved password security baseline or forced expiry enforcement.

import { Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional MASTER_DB security persistence; not live enforcement.
 * Maps persistence table `superadmin_security_password_policies`.
 */
@Entity('superadmin_security_password_policies')
@Check('CHK_superadmin_security_password_policies_scope', "scope_key = 'PLATFORM'")
@Check('CHK_superadmin_security_password_policies_length', "min_length BETWEEN 8 AND 128")
@Check('CHK_superadmin_security_password_policies_expiry', "expiry_days BETWEEN 1 AND 365")
@Check('CHK_superadmin_security_password_policies_revision', "revision >= 0")
@Check('CHK_superadmin_security_password_policies_not_deleted', "deleted_at IS NULL")
@Unique('UQ_superadmin_security_password_policies_scope', ["scopeKey"])
@Index('IDX_superadmin_security_password_policies_actor', ["updatedById"])

export class SuperadminSecurityPasswordPolicyPasswordPolicyEntity extends BaseMasterEntity {
  @Column({"name":"scope_key","type":"text","nullable":false,"comment":"Persisted scope key value for superadmin_security_password_policies records."})
  declare scopeKey: string;

  @Column({"name":"require_upper","type":"boolean","nullable":false,"comment":"Persisted require upper value for superadmin_security_password_policies records."})
  declare requireUpper: boolean;

  @Column({"name":"require_symbol","type":"boolean","nullable":false,"comment":"Persisted require symbol value for superadmin_security_password_policies records."})
  declare requireSymbol: boolean;

  @Column({"name":"require_numbers","type":"boolean","nullable":true,"comment":"Persisted require numbers value for superadmin_security_password_policies records."})
  declare requireNumbers: boolean | null;

  @Column({"name":"min_length","type":"integer","nullable":false,"comment":"Persisted min length value for superadmin_security_password_policies records."})
  declare minLength: number;

  @Column({"name":"expiry_days","type":"integer","nullable":false,"comment":"Persisted expiry days value for superadmin_security_password_policies records."})
  declare expiryDays: number;

  @Column({"name":"updated_by_id","type":"uuid","nullable":false,"comment":"Persisted updated by id value for superadmin_security_password_policies records."})
  declare updatedById: string;

  @Column({"name":"revision","type":"integer","nullable":false,"comment":"Persisted revision value for superadmin_security_password_policies records."})
  declare revision: number;

  @ManyToOne('CoreUsersEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'updated_by_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_security_password_policies_actor'})
  declare actorRelation: unknown;
}
