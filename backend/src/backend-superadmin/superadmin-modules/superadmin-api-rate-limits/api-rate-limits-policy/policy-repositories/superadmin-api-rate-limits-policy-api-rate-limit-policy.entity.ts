// Conditional MASTER_DB configuration; does not enforce request limits.
import { Entity, Column, Check, Unique } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';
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
  @Column({name:'scope_key',type:'text'}) declare scopeKey: 'PLATFORM';
  @Column({name:'requests_per_minute',type:'integer'}) declare requestsPerMinute: number;
  @Column({name:'daily_quota',type:'bigint'}) declare dailyQuota: string;
  @Column({name:'burst_limit',type:'integer'}) declare burstLimit: number;
  @Column({name:'enforce_ip_allowlist',type:'boolean'}) declare enforceIpAllowlist: boolean;
  @Column({name:'global_ip_allowlist',type:'cidr',array:true}) declare globalIpAllowlist: string[];
  @Column({name:'revision',type:'integer',default:0}) declare revision: number;
}
