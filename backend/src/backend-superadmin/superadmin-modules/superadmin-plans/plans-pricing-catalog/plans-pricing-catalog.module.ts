// RESPONSIBILITY: Explicit owner-local Nest registration; no default or implicit runtime activation.
// FLOW: superadmin domain aggregator module -> SuperadminPlansPricingCatalogModule -> controllers/providers

import {Module,type DynamicModule} from '@nestjs/common';

import {CorePlatformJwtGuard,PLATFORM_IDENTITY} from '@/core/identity/guards/core-platform-jwt.guard.js';
import {CoreApiExceptionFilter} from '@/core/http/filters/core-api-exception.filter.js';

import {SuperadminPlansPricingCatalogHttpBoundary} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-controllers/superadmin-plans-pricing-catalog-http.boundary.js';
import {SuperadminPlansPricingCatalogQueryController} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-controllers/superadmin-plans-pricing-catalog-query.controller.js';
import {SuperadminPlansPricingCatalogCommandController} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-controllers/superadmin-plans-pricing-catalog-command.controller.js';

import type {VerifiedPlatformIdentityPort} from '@/core/authorization/services/core-platform-command-policy.service.js';

@Module({})
export class SuperadminPlansPricingCatalogModule {
 static register(boundary:SuperadminPlansPricingCatalogHttpBoundary,identity:VerifiedPlatformIdentityPort):DynamicModule{return {module:SuperadminPlansPricingCatalogModule,controllers:[SuperadminPlansPricingCatalogQueryController,SuperadminPlansPricingCatalogCommandController],providers:[{provide:SuperadminPlansPricingCatalogHttpBoundary,useValue:boundary},{provide:PLATFORM_IDENTITY,useValue:identity},CorePlatformJwtGuard,CoreApiExceptionFilter]};}
}
