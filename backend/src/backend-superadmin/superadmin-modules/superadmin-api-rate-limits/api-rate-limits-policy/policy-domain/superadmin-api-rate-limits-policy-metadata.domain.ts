// RESPONSIBILITY: Framework-free domain rules/models for api-rate-limits-policy (metadata).
// FLOW: services/repositories -> superadmin-api-rate-limits-policy-metadata.domain.ts

import { isIP } from 'node:net';

import { InternalServerErrorException } from '@nestjs/common';

const int32 = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= 2147483647;
/** Syntax validation only; PostgreSQL CIDR additionally validates network alignment. */
function cidr(v: unknown): v is string {
  if (typeof v !== 'string' || v.length > 64) return false;
  const parts = v.split('/');
  if (parts.length !== 2 || !/^(0|[1-9][0-9]{0,2})$/.test(parts[1]) || parts[0].includes('%')) return false;
  const family = isIP(parts[0]);
  return family !== 0 && Number(parts[1]) <= (family === 4 ? 32 : 128);
}
export interface RatePolicyMetadata {
  readonly requestsPerMinute: number; readonly dailyQuota: string; readonly burstLimit: number;
  readonly enforceIpAllowlist: boolean; readonly globalIpAllowlist: readonly string[];
}
/** Candidate input normalization; not an authorization, counter or enforcement decision. */
export function validateRatePolicy(rpm: unknown, quota: unknown, burst: unknown, enforce: unknown, ips: unknown): RatePolicyMetadata {
  if (!int32(rpm) || !int32(burst)) throw new InternalServerErrorException('RATE_POLICY_LIMIT_INVALID');
  if (typeof quota !== 'number' || !Number.isSafeInteger(quota) || quota < 0) throw new InternalServerErrorException('RATE_POLICY_QUOTA_INVALID');
  if (typeof enforce !== 'boolean') throw new InternalServerErrorException('RATE_POLICY_ENFORCEMENT_INVALID');
  if (!Array.isArray(ips) || ips.length > 128) throw new InternalServerErrorException('RATE_POLICY_IP_INVALID');
  const values: string[] = [];
  for (let i = 0; i < ips.length; i++) {
    const d = Object.getOwnPropertyDescriptor(ips, String(i));
    if (!d || !('value' in d) || !cidr(d.value) || values.includes(d.value)) throw new InternalServerErrorException('RATE_POLICY_IP_INVALID');
    values.push(d.value);
  }
  return Object.freeze({requestsPerMinute:rpm,dailyQuota:String(quota),burstLimit:burst,enforceIpAllowlist:enforce,globalIpAllowlist:Object.freeze(values)});
}
