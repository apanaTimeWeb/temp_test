import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { z } from 'zod';

export const ApiRateLimitPolicySchema = z
  .object({
    planCode: z.enum(['STARTER', 'PRO', 'ENTERPRISE']),
    requestsPerMinute: z.coerce.number().int().min(10).max(100000),
    burstLimit: z.coerce.number().int().min(10).max(200000),
  })
  .strict();

export interface ApiRateLimitPolicyRecord {
  readonly planCode: string;
  readonly requestsPerMinute: number;
  readonly burstLimit: number;
  readonly updatedAt: string;
}

@Injectable()
export class SuperadminApiRateLimitsPolicyService {
  private readonly policies = new Map<string, ApiRateLimitPolicyRecord>();

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.api_rate_limits.view')) {
      throw new ForbiddenException('API_RATE_LIMITS.FORBIDDEN');
    }
    return { total: this.policies.size, items: Array.from(this.policies.values()) };
  }

  upsert(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.api_rate_limits.manage')) {
      throw new ForbiddenException('API_RATE_LIMITS.FORBIDDEN');
    }
    const parsed = ApiRateLimitPolicySchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const record: ApiRateLimitPolicyRecord = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    this.policies.set(record.planCode, record);
    return record;
  }
}
