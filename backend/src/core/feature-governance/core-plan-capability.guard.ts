// RESPONSIBILITY: Fail-closed NestJS guard enforcing SaaS plan capabilities (apiAccess, exportAccess, advancedReports) and feature bundles after JWT auth.
// FLOW: JwtAuthGuard -> RolesGuard -> CoreFeatureEntitlementGuard -> CorePlanCapabilityGuard -> Controller handler

import {
  ForbiddenException,
  Inject,
  Injectable,
  Optional,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { uuid } from '@/core/database/database-policy.js';
import {
  CorePlanCapabilityService,
  type PlanCapabilityKey,
} from '@/core/feature-governance/core-plan-capability.service.js';
import { REQUIRE_PLAN_CAPABILITY_METADATA_KEY } from '@/core/feature-governance/core-require-plan-capability.decorator.js';

interface TenantScopedRequest {
  readonly tenantContext?: {
    readonly libraryId?: unknown;
  };
}

function readRequiredCapability(
  reflector: Reflector | undefined,
  context: ExecutionContext,
): PlanCapabilityKey | undefined {
  if (reflector && typeof reflector.getAllAndOverride === 'function') {
    return reflector.getAllAndOverride<PlanCapabilityKey | undefined>(REQUIRE_PLAN_CAPABILITY_METADATA_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
  }
  const handlerMeta = Reflect.getMetadata(REQUIRE_PLAN_CAPABILITY_METADATA_KEY, context.getHandler()) as PlanCapabilityKey | undefined;
  return handlerMeta ?? (Reflect.getMetadata(REQUIRE_PLAN_CAPABILITY_METADATA_KEY, context.getClass()) as PlanCapabilityKey | undefined);
}

@Injectable()
export class CorePlanCapabilityGuard implements CanActivate {
  constructor(
    @Optional() private readonly reflector?: Reflector,
    @Optional() @Inject(CorePlanCapabilityService) private readonly capabilities?: CorePlanCapabilityService,
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const capability = readRequiredCapability(this.reflector, context);
    if (!capability) return true;

    const request = context.switchToHttp().getRequest<TenantScopedRequest>();
    const libraryId = request?.tenantContext?.libraryId;
    if (!uuid(libraryId)) {
      throw new ForbiddenException({
        errorCode: 'CAPABILITY.CONTEXT.MISSING',
        messageKey: 'capability.context.missing',
        message: 'Verified tenant context is required for plan capability checks.',
      });
    }
    if (!this.capabilities || !this.dataSource?.isInitialized) {
      throw new ForbiddenException({
        errorCode: 'CAPABILITY.VERIFICATION.UNAVAILABLE',
        messageKey: 'capability.verification.unavailable',
        message: 'Plan capability verification is currently unavailable.',
      });
    }

    await this.capabilities.assertCapability(this.dataSource, libraryId, capability);
    return true;
  }
}
