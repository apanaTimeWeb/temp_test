// RESPONSIBILITY: Explicit host composition of both autonomous Plans leaves; never auto-register routes.
// FLOW: superadmin domain aggregator module -> SuperadminPlansModule -> controllers/providers

import { InternalServerErrorException, Module, type DynamicModule } from '@nestjs/common';

import {CorePlatformAccessTokenService,type JwtVerifyPort,type PlatformTokenConfig} from '@/core/identity/services/core-platform-access-token.service.js';
import {CorePlatformRateLimitService,type RateTier} from '@/core/http/services/core-platform-rate-limit.service.js';
import {CorePlatformRequestService} from '@/core/http/services/core-platform-request.service.js';
import {CoreIoredisCommandAdapter,type IoredisCommandClient} from '@/core/redis/adapters/core-ioredis-command.adapter.js';

import {SuperadminPlansPricingCatalogModule} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/plans-pricing-catalog.module.js';
import {SuperadminPlansPromotionsModule} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/plans-promotions.module.js';
import {SuperadminPlansPricingCatalogHttpBoundary} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-controllers/superadmin-plans-pricing-catalog-http.boundary.js';
import {SuperadminPlansPromotionsHttpBoundary} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-controllers/superadmin-plans-promotions-http.boundary.js';
import {bindSuperadminPlansPricingCatalogRuntime,type PlanRuntimeConfiguration} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-runtime.factory.js';
import {bindSuperadminPlansPromotionsRuntime,type PromotionRuntimeConfiguration} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-runtime.factory.js';

import type {DataSource} from 'typeorm';
import type {PlanDependencyEvidence} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-activation.service.js';

export interface PlansModuleConfiguration{readonly identity:PlatformTokenConfig;readonly rate:{namespace:string;read:RateTier;write:RateTier};readonly catalog:PlanRuntimeConfiguration;readonly promotions:PromotionRuntimeConfiguration}
@Module({})
export class SuperadminPlansModule {
 static async register(source:DataSource,jwt:JwtVerifyPort,client:IoredisCommandClient,config:PlansModuleConfiguration,dependency:PlanDependencyEvidence,reportLeaseIssue:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void,onCatalogChanged?:()=>Promise<void>):Promise<DynamicModule>{
  if(config.catalog.masterDatabase!==config.promotions.masterDatabase||config.catalog.command.scopeKey!==config.promotions.command.scopeKey||config.catalog.redis.namespace!==config.promotions.redis.namespace)throw new InternalServerErrorException('PLANS.HOST.CONFIG_MISMATCH');
  const redis=new CoreIoredisCommandAdapter(client);
  const identity=new CorePlatformAccessTokenService(jwt,config.identity),request=new CorePlatformRequestService(identity,new CorePlatformRateLimitService(redis,config.rate));
  const catalog=await bindSuperadminPlansPricingCatalogRuntime(source,identity,redis,config.catalog,reportLeaseIssue,dependency),promotions=await bindSuperadminPlansPromotionsRuntime(source,identity,redis,config.promotions,reportLeaseIssue);
  return {module:SuperadminPlansModule,imports:[SuperadminPlansPricingCatalogModule.register(new SuperadminPlansPricingCatalogHttpBoundary(request,catalog.queries,catalog.commands,onCatalogChanged),identity),SuperadminPlansPromotionsModule.register(new SuperadminPlansPromotionsHttpBoundary(request,promotions.queries,promotions.commands),identity)]};
 }
}
