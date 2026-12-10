// RESPONSIBILITY: Conditional MASTER_DB security persistence; not live enforcement.
// FLOW: repositories -> SuperadminSecurityIpFirewallIpRuleEntity -> table superadmin_security_ip_rules

// CIDR uses native PostgreSQL network type. Equal active networks unique regardless of rule type; overlap, trusted proxy/client IP and lockout-safe rule precedence require host contract. Client addedBy is not trusted actor identity.

import { Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional MASTER_DB security persistence; not live enforcement.
 * Maps persistence table `superadmin_security_ip_rules`.
 */
@Entity('superadmin_security_ip_rules')
@Check('CHK_superadmin_security_ip_rules_type', "rule_type IN ('ALLOWED','BLOCKED')")
@Check('CHK_superadmin_security_ip_rules_reason', "length(btrim(reason)) BETWEEN 1 AND 4000")
@Check('CHK_superadmin_security_ip_rules_revision', "revision >= 0")

@Index('IDX_superadmin_security_ip_rules_actor', ["addedById"])
@Index('IDX_superadmin_security_ip_rules_created', ["createdAt"])
@Index('IDX_sa_sec_ip_rules_type_active', ["ruleType","createdAt"], {where:"deleted_at IS NULL"})
@Index('UQ_superadmin_security_ip_rules_active_range', ["ipRange"], {unique:true,where:"deleted_at IS NULL"})
export class SuperadminSecurityIpFirewallIpRuleEntity extends BaseMasterEntity {
  @Column({"name":"ip_range","type":"cidr","nullable":false,"comment":"Persisted ip range value for superadmin_security_ip_rules records."})
  declare ipRange: string;

  @Column({"name":"rule_type","type":"text","nullable":false,"comment":"Persisted rule type value for superadmin_security_ip_rules records."})
  declare ruleType: string;

  @Column({"name":"reason","type":"text","nullable":false,"comment":"Persisted reason value for superadmin_security_ip_rules records."})
  declare reason: string;

  @Column({"name":"added_by_id","type":"uuid","nullable":false,"comment":"Persisted added by id value for superadmin_security_ip_rules records."})
  declare addedById: string;

  @Column({"name":"revision","type":"integer","nullable":false,"comment":"Persisted revision value for superadmin_security_ip_rules records."})
  declare revision: number;

  @ManyToOne('CoreUsersEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'added_by_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_security_ip_rules_actor'})
  declare actorRelation: unknown;
}
