// RESPONSIBILITY: Application service for api-rate-limits-policy: enforces RBAC, validates policy bounds, and orchestrates SuperadminApiRateLimitsPolicyRepository.
// FLOW: Controllers -> SuperadminApiRateLimitsPolicyService -> SuperadminApiRateLimitsPolicyRepository

import { Injectable, Optional } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_API_RATE_LIMITS_PLAN_CODES,
  SUPERADMIN_API_RATE_LIMITS_POLICY_ERRORS,
  SUPERADMIN_API_RATE_LIMITS_POLICY_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-constants/superadmin-api-rate-limits-policy-constants.js';
import type { SuperadminApiRateLimitsPolicyFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-dto/superadmin-api-rate-limits-policy-filter.dto.js';
import type { SuperadminApiRateLimitsPolicyProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-dto/superadmin-api-rate-limits-policy-projection-response.dto.js';
import {
  SuperadminApiRateLimitsPolicyInternalException,
  SuperadminApiRateLimitsPolicyValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-exceptions/superadmin-api-rate-limits-policy-exceptions.js';
import { SuperadminApiRateLimitsPolicyRepository } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-repositories/superadmin-api-rate-limits-policy.repository.js';

export const ApiRateLimitPolicySchema = z
  .object({
    planCode: z.enum(SUPERADMIN_API_RATE_LIMITS_PLAN_CODES),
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

export interface SuperadminApiRateLimitsPolicyActor {
  actorId: string;
  roleId: string;
  permissions: readonly string[];
}

/**
 * Application service for querying and upserting superadmin API rate-limit policies.
 */
@Injectable()
export class SuperadminApiRateLimitsPolicyService {
  constructor(@Optional() private readonly repo?: SuperadminApiRateLimitsPolicyRepository) {}

  private assertRepository(): SuperadminApiRateLimitsPolicyRepository {
    if (!this.repo) {
      throw new SuperadminApiRateLimitsPolicyInternalException('Rate-limit policy repository is not available');
    }
    return this.repo;
  }

  /**
   * Lists rate-limit policies matching optional planCode filter.
   */
  async list(
    actor: SuperadminApiRateLimitsPolicyActor,
    filter?: Pick<SuperadminApiRateLimitsPolicyFilterDto, 'planCode'>,
  ): Promise<SuperadminApiRateLimitsPolicyProjectionResponseDto> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_API_RATE_LIMITS_POLICY_PERMISSIONS.VIEW,
      SUPERADMIN_API_RATE_LIMITS_POLICY_ERRORS.FORBIDDEN,
    );
    const items = await this.assertRepository().findAllAsync({ planCode: filter?.planCode });
    return { total: items.length, items };
  }

  /**
   * Validates and upserts a rate-limit policy for a subscription plan code.
   */
  async upsert(
    actor: SuperadminApiRateLimitsPolicyActor,
    rawInput: unknown,
  ): Promise<ApiRateLimitPolicyRecord> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_API_RATE_LIMITS_POLICY_PERMISSIONS.MANAGE,
      SUPERADMIN_API_RATE_LIMITS_POLICY_ERRORS.FORBIDDEN,
    );
    const parsed = ApiRateLimitPolicySchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminApiRateLimitsPolicyValidationException(parsed.error.message);
    }
    const record: ApiRateLimitPolicyRecord = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.assertRepository().saveAsync(record);
  }
}
