// RESPONSIBILITY: Explicit owner-local Nest registration; no default or implicit runtime activation.
import {Module,type DynamicModule} from '@nestjs/common';
import type {VerifiedPlatformIdentityPort} from '../../../../core/authorization/services/core-platform-command-policy.service.ts';
import {CorePlatformJwtGuard,PLATFORM_IDENTITY} from '../../../../core/identity/guards/core-platform-jwt.guard.ts';
import {CoreApiExceptionFilter} from '../../../../core/http/filters/core-api-exception.filter.ts';
import {SuperadminPlansPromotionsHttpBoundary} from './promotions-controllers/superadmin-plans-promotions-http.boundary.ts';
import {SuperadminPlansPromotionsQueryController} from './promotions-controllers/superadmin-plans-promotions-query.controller.ts';
import {SuperadminPlansPromotionsCommandController} from './promotions-controllers/superadmin-plans-promotions-command.controller.ts';
@Module({})
export class SuperadminPlansPromotionsModule {
 static register(boundary:SuperadminPlansPromotionsHttpBoundary,identity:VerifiedPlatformIdentityPort):DynamicModule{return {module:SuperadminPlansPromotionsModule,controllers:[SuperadminPlansPromotionsQueryController,SuperadminPlansPromotionsCommandController],providers:[{provide:SuperadminPlansPromotionsHttpBoundary,useValue:boundary},{provide:PLATFORM_IDENTITY,useValue:identity},CorePlatformJwtGuard,CoreApiExceptionFilter]};}
}
