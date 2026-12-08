// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable, Optional } from '@nestjs/common';
import { z } from 'zod';
import { SuperadminApiRateLimitsPolicyRepository } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-repositories/superadmin-api-rate-limits-policy.repository.js';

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

/**
 * superadmin-api-rate-limits-policy.service implementation.
 */
@Injectable()
export class SuperadminApiRateLimitsPolicyService {
  private readonly repo: SuperadminApiRateLimitsPolicyRepository;

  constructor(@Optional() repository?: SuperadminApiRateLimitsPolicyRepository) {
    this.repo = repository ?? new SuperadminApiRateLimitsPolicyRepository();
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.api_rate_limits.view')) {
      throw new ForbiddenException('API_RATE_LIMITS.FORBIDDEN');
    }
    const items = this.repo.findAll();
    return { total: items.length, items };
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
    return this.repo.save(record);
  }
}
