// RESPONSIBILITY: Conditional MASTER_DB security persistence; not live enforcement.
// FLOW: repositories -> SuperadminSecurityLoginSecurityLoginPolicyEntity -> table superadmin_security_login_policies

// One platform singleton candidate; UI integer bounds in minutes. No authentication counter, lockout or token/session revocation implemented here. Existing core identity owns actual authentication and sessions.

import { Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional MASTER_DB security persistence; not live enforcement.
 * Maps persistence table `superadmin_security_login_policies`.
 */
@Entity('superadmin_security_login_policies')
@Check('CHK_superadmin_security_login_policies_scope', "scope_key = 'PLATFORM'")
@Check('CHK_superadmin_security_login_policies_failed', "max_failed BETWEEN 1 AND 20")
@Check('CHK_superadmin_security_login_policies_lock', "lock_duration_minutes BETWEEN 1 AND 1440")
@Check('CHK_superadmin_security_login_policies_timeout', "session_timeout_minutes BETWEEN 1 AND 10080")
@Check('CHK_superadmin_security_login_policies_revision', "revision >= 0")
@Check('CHK_superadmin_security_login_policies_not_deleted', "deleted_at IS NULL")
@Unique('UQ_superadmin_security_login_policies_scope', ["scopeKey"])
@Index('IDX_superadmin_security_login_policies_actor', ["updatedById"])

export class SuperadminSecurityLoginSecurityLoginPolicyEntity extends BaseMasterEntity {
  @Column({"name":"scope_key","type":"text","nullable":false,"comment":"Persisted scope key value for superadmin_security_login_policies records."})
  declare scopeKey: string;

  @Column({"name":"max_failed","type":"integer","nullable":false,"comment":"Persisted max failed value for superadmin_security_login_policies records."})
  declare maxFailed: number;

  @Column({"name":"lock_duration_minutes","type":"integer","nullable":false,"comment":"Persisted lock duration minutes value for superadmin_security_login_policies records."})
  declare lockDurationMinutes: number;

  @Column({"name":"session_timeout_minutes","type":"integer","nullable":false,"comment":"Persisted session timeout minutes value for superadmin_security_login_policies records."})
  declare sessionTimeoutMinutes: number;

  @Column({"name":"force_logout","type":"boolean","nullable":false,"comment":"Persisted force logout value for superadmin_security_login_policies records."})
  declare forceLogout: boolean;

  @Column({"name":"updated_by_id","type":"uuid","nullable":false,"comment":"Persisted updated by id value for superadmin_security_login_policies records."})
  declare updatedById: string;

  @Column({"name":"revision","type":"integer","nullable":false,"comment":"Persisted revision value for superadmin_security_login_policies records."})
  declare revision: number;

  @ManyToOne('CoreUsersEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'updated_by_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_security_login_policies_actor'})
  declare actorRelation: unknown;
}
