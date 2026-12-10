// RESPONSIBILITY: Explicit owner-local Nest registration; no default or implicit runtime activation.
// FLOW: superadmin domain aggregator module -> SuperadminPlansPromotionsModule -> controllers/providers

import {Module,type DynamicModule} from '@nestjs/common';

import {CorePlatformJwtGuard,PLATFORM_IDENTITY} from '@/core/identity/guards/core-platform-jwt.guard.js';
import {CoreApiExceptionFilter} from '@/core/http/filters/core-api-exception.filter.js';

import {SuperadminPlansPromotionsHttpBoundary} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-controllers/superadmin-plans-promotions-http.boundary.js';
import {SuperadminPlansPromotionsQueryController} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-controllers/superadmin-plans-promotions-query.controller.js';
import {SuperadminPlansPromotionsCommandController} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-controllers/superadmin-plans-promotions-command.controller.js';

import type {VerifiedPlatformIdentityPort} from '@/core/authorization/services/core-platform-command-policy.service.js';

@Module({})
export class SuperadminPlansPromotionsModule {
 static register(boundary:SuperadminPlansPromotionsHttpBoundary,identity:VerifiedPlatformIdentityPort):DynamicModule{return {module:SuperadminPlansPromotionsModule,controllers:[SuperadminPlansPromotionsQueryController,SuperadminPlansPromotionsCommandController],providers:[{provide:SuperadminPlansPromotionsHttpBoundary,useValue:boundary},{provide:PLATFORM_IDENTITY,useValue:identity},CorePlatformJwtGuard,CoreApiExceptionFilter]};}
}
