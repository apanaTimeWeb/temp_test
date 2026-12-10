// RESPONSIBILITY: Application service for api-rate-limits-policy (api rate limits policy): orchestrates SuperadminApiRateLimitsPolicyRepository; owns no SQL (Rule 7).
// FLOW: SuperadminApiRateLimitsPolicyCommandController | SuperadminApiRateLimitsPolicyQueryController -> SuperadminApiRateLimitsPolicyService -> SuperadminApiRateLimitsPolicyRepository

import { BadRequestException, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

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

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.api_rate_limits.view', 'API_RATE_LIMITS.FORBIDDEN');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Executes upsert operation.
   * @returns Promise resolving to the operation result.
   */
  async upsert(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.api_rate_limits.manage', 'API_RATE_LIMITS.FORBIDDEN');
    const parsed = ApiRateLimitPolicySchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const record: ApiRateLimitPolicyRecord = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(record);
  }
}
