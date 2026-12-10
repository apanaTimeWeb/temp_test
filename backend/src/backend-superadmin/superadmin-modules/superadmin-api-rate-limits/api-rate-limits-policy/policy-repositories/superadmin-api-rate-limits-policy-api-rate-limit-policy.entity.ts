// RESPONSIBILITY: ORM entity SuperadminApiRateLimitsPolicyApiRateLimitPolicyEntity mapped to table superadmin_api_rate_limits_api_rate_limit_policies for api-rate-limits-policy; persistence-only shape (Rule 89).
// FLOW: repositories -> SuperadminApiRateLimitsPolicyApiRateLimitPolicyEntity -> table superadmin_api_rate_limits_api_rate_limit_policies

// Conditional MASTER_DB configuration; does not enforce request limits.

import { Entity, Column, Check, Unique } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional MASTER_DB configuration; does not enforce request limits.
 * Maps persistence table `superadmin_api_rate_limits_api_rate_limit_policies`.
 */
@Entity('superadmin_api_rate_limits_api_rate_limit_policies')
@Unique('UQ_sa_rate_scope', ['scopeKey'])
@Check('CHK_sa_rate_scope', "scope_key = 'PLATFORM'")
@Check('CHK_sa_rate_rpm', 'requests_per_minute > 0')
@Check('CHK_sa_rate_daily', 'daily_quota BETWEEN 0 AND 9007199254740991')
@Check('CHK_sa_rate_burst', 'burst_limit > 0')
@Check('CHK_sa_rate_ips', 'cardinality(global_ip_allowlist) <= 128 AND array_position(global_ip_allowlist, NULL) IS NULL')
@Check('CHK_sa_rate_revision', 'revision >= 0')
@Check('CHK_sa_rate_retention', 'deleted_at IS NULL')
export class SuperadminApiRateLimitsPolicyApiRateLimitPolicyEntity extends BaseMasterEntity {
  @Column({name:'scope_key',type:'text',comment:"Persisted scope key value for superadmin_api_rate_limits_api_rate_limit_policies records."}) declare scopeKey: 'PLATFORM';
  @Column({name:'requests_per_minute',type:'integer',comment:"Persisted requests per minute value for superadmin_api_rate_limits_api_rate_limit_policies records."}) declare requestsPerMinute: number;
  @Column({name:'daily_quota',type:'bigint',comment:"Persisted daily quota value for superadmin_api_rate_limits_api_rate_limit_policies records."}) declare dailyQuota: string;
  @Column({name:'burst_limit',type:'integer',comment:"Persisted burst limit value for superadmin_api_rate_limits_api_rate_limit_policies records."}) declare burstLimit: number;
  @Column({name:'enforce_ip_allowlist',type:'boolean',comment:"Persisted enforce ip allowlist value for superadmin_api_rate_limits_api_rate_limit_policies records."}) declare enforceIpAllowlist: boolean;
  @Column({name:'global_ip_allowlist',type:'cidr',array:true,comment:"Persisted global ip allowlist value for superadmin_api_rate_limits_api_rate_limit_policies records."}) declare globalIpAllowlist: string[];
  @Column({name:'revision',type:'integer',default:0,comment:"Persisted revision value for superadmin_api_rate_limits_api_rate_limit_policies records."}) declare revision: number;
}
