// RESPONSIBILITY: Application service for api-rate-limits-policy: enforces RBAC, validates policy bounds, and orchestrates SuperadminApiRateLimitsPolicyRepository.
// FLOW: Controllers -> SuperadminApiRateLimitsPolicyService -> SuperadminApiRateLimitsPolicyRepository

import { Injectable, Optional } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_API_RATE_LIMITS_PLAN_CODES,
  SUPERADMIN_API_RATE_LIMITS_POLICY_ERRORS,
  SUPERADMIN_API_RATE_LIMITS_POLICY_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-constants/superadmin-api-rate-limits-policy-constants.js';
import { validateRatePolicy } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-domain/superadmin-api-rate-limits-policy-metadata.domain.js';
import type { SuperadminApiRateLimitsPolicyFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-dto/superadmin-api-rate-limits-policy-filter.dto.js';
import type { SuperadminApiRateLimitsPolicyProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-dto/superadmin-api-rate-limits-policy-projection-response.dto.js';
import {
  SuperadminApiRateLimitsPolicyInternalException,
  SuperadminApiRateLimitsPolicyValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-exceptions/superadmin-api-rate-limits-policy-exceptions.js';
import { SuperadminApiRateLimitsPolicyRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-repositories/superadmin-api-rate-limits-policy.repository.js';
import { formatIntegrationsZodIssues } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';

export const ApiRateLimitPolicySchema = z
  .object({
    planCode: z.enum(SUPERADMIN_API_RATE_LIMITS_PLAN_CODES).default('ENTERPRISE'),
    requestsPerMinute: z.coerce.number().int().min(10).max(100000),
    burstLimit: z.coerce.number().int().min(10).max(200000),
    dailyQuota: z.coerce.number().int().min(0).max(100000000).optional(),
    enforceIpAllowlist: z.boolean().optional(),
    globalIpAllowlist: z.array(z.string().trim().min(1).max(64)).max(128).optional(),
  })
  .strict();

export interface ApiRateLimitPolicyRecord {
  readonly planCode: string;
  readonly requestsPerMinute: number;
  readonly burstLimit: number;
  readonly dailyQuota?: number;
  readonly enforceIpAllowlist?: boolean;
  readonly globalIpAllowlist?: readonly string[];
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
      throw new SuperadminApiRateLimitsPolicyValidationException(formatIntegrationsZodIssues(parsed.error));
    }
    const { dailyQuota, enforceIpAllowlist, globalIpAllowlist } = parsed.data;
    if (dailyQuota !== undefined || enforceIpAllowlist !== undefined || globalIpAllowlist !== undefined) {
      try {
        validateRatePolicy(
          parsed.data.requestsPerMinute,
          dailyQuota ?? 0,
          parsed.data.burstLimit,
          enforceIpAllowlist ?? false,
          globalIpAllowlist ?? [],
        );
      } catch (err) {
        throw new SuperadminApiRateLimitsPolicyValidationException(
          err instanceof Error ? err.message : 'RATE_POLICY_METADATA_INVALID',
        );
      }
    }
    const record: ApiRateLimitPolicyRecord = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.assertRepository().saveAsync(record, { actorId: actor.actorId, roleId: actor.roleId });
  }
}
