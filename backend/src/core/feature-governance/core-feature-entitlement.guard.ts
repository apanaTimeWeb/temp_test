// RESPONSIBILITY: Fail-closed NestJS guard enforcing tenant/branch/portal feature entitlements after JWT authentication.
// FLOW: JwtAuthGuard -> RolesGuard -> CoreFeatureEntitlementGuard -> Controller handler (or 403 FEATURE.MODULE.LOCKED|DISABLED)

import {
  ForbiddenException,
  Inject,
  Injectable,
  Optional,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { uuid } from '@/core/database/database-policy.js';
import {
  getCatalogEntry,
  isBillingRecoveryModuleId,
} from '@/core/feature-governance/core-feature-entitlement.catalog.js';
import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';
import { REQUIRE_FEATURE_METADATA_KEY } from '@/core/feature-governance/core-require-feature.decorator.js';

interface TenantScopedRequest {
  readonly tenantContext?: {
    readonly libraryId?: unknown;
    readonly branchId?: unknown;
  };
}

function readRequiredFeature(
  reflector: Reflector | undefined,
  context: ExecutionContext,
): string | undefined {
  if (reflector && typeof reflector.getAllAndOverride === 'function') {
    return reflector.getAllAndOverride<string | undefined>(REQUIRE_FEATURE_METADATA_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
  }
  const handlerMeta = Reflect.getMetadata(REQUIRE_FEATURE_METADATA_KEY, context.getHandler()) as string | undefined;
  if (handlerMeta) return handlerMeta;
  return Reflect.getMetadata(REQUIRE_FEATURE_METADATA_KEY, context.getClass()) as string | undefined;
}

@Injectable()
export class CoreFeatureEntitlementGuard implements CanActivate {
  constructor(
    @Optional() private readonly reflector?: Reflector,
    @Optional() @Inject(CoreFeatureEntitlementService) private readonly entitlements?: CoreFeatureEntitlementService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const moduleId = readRequiredFeature(this.reflector, context);
    if (!moduleId) return true;

    const entry = getCatalogEntry(moduleId);
    if (!entry) {
      throw new ForbiddenException({
        errorCode: 'FEATURE.MODULE.DISABLED',
        messageKey: 'feature.module.unknown',
        message: 'Requested feature module is not registered.',
      });
    }
    // Only strict Billing-Recovery screens bypass tenant entitlement checks (Support/Profile/Security).
    // Operational isCore modules (Collect Fee, Attendance, New Admission, Seats, Members) MUST be checked
    // so SUSPENDED/EXPIRED/CANCELLED tenants cannot keep running the library for free.
    if (isBillingRecoveryModuleId(entry.moduleId)) return true;

    const request = context.switchToHttp().getRequest<TenantScopedRequest>();
    const libraryId = request?.tenantContext?.libraryId;
    if (!uuid(libraryId)) {
      throw new ForbiddenException({
        errorCode: 'FEATURE.CONTEXT.MISSING',
        messageKey: 'feature.context.missing',
        message: 'Verified tenant context is required for feature entitlement checks.',
      });
    }

    if (!this.entitlements) {
      throw new ForbiddenException({
        errorCode: 'FEATURE.ENTITLEMENT.UNAVAILABLE',
        messageKey: 'feature.entitlement.unavailable',
        message: 'Feature entitlement verification is currently unavailable.',
      });
    }

    const rawBranch = request?.tenantContext?.branchId;
    const branchId = uuid(rawBranch) ? rawBranch : null;
    const snapshot = await this.entitlements.getPortalSnapshot({
      libraryId,
      portal: entry.portal,
      branchId,
    });
    const decision =
      snapshot.decisions[entry.moduleId] ??
      (await this.entitlements.checkModuleAccess({
        libraryId,
        portal: entry.portal,
        moduleId: entry.moduleId,
        branchId,
      }));
    if (decision.allowed) return true;

    const isLocked = decision.visibility === 'LOCKED';
    const isSuspended = decision.reason === 'SUBSCRIPTION_SUSPENDED';
    const isExpired = decision.reason === 'SUBSCRIPTION_EXPIRED';
    const messageKey = isSuspended
      ? 'feature.subscription.suspended'
      : isExpired
        ? 'feature.subscription.expired'
        : isLocked
          ? 'feature.module.locked'
          : 'feature.module.disabled';
    const message = isSuspended
      ? 'Your subscription is suspended. Please contact support or renew your plan to resume operations.'
      : isExpired
        ? 'Your subscription has expired. Please renew your plan to continue using this module.'
        : isLocked
          ? `${entry.name} is not included in your current plan. Upgrade to unlock.`
          : `${entry.name} is currently disabled for this workspace.`;
    throw new ForbiddenException({
      errorCode: isLocked ? 'FEATURE.MODULE.LOCKED' : 'FEATURE.MODULE.DISABLED',
      messageKey,
      message,
      details: {
        featureKey: decision.moduleId,
        portal: decision.portal,
        visibility: decision.visibility,
        reason: decision.reason,
        upgradeAvailable: decision.upgradeAvailable,
        subscriptionStatus: snapshot.subscriptionStatus ?? 'UNKNOWN',
      },
    });
  }
}
