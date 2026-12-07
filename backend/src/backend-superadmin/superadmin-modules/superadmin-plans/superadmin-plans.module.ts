// RESPONSIBILITY: Explicit host composition of both autonomous Plans leaves; never auto-register routes.
import {Module,type DynamicModule} from '@nestjs/common';
import type {DataSource} from 'typeorm';
import {CorePlatformAccessTokenService,type JwtVerifyPort,type PlatformTokenConfig} from '../../../core/identity/services/core-platform-access-token.service.ts';
import {CorePlatformRateLimitService,type RateTier} from '../../../core/http/services/core-platform-rate-limit.service.ts';
import {CorePlatformRequestService} from '../../../core/http/services/core-platform-request.service.ts';
import {CoreIoredisCommandAdapter,type IoredisCommandClient} from '../../../core/redis/adapters/core-ioredis-command.adapter.ts';
import {SuperadminPlansPricingCatalogModule} from './plans-pricing-catalog/superadmin-plans-pricing-catalog.module.ts';
import {SuperadminPlansPromotionsModule} from './plans-promotions/superadmin-plans-promotions.module.ts';
import {SuperadminPlansPricingCatalogHttpBoundary} from './plans-pricing-catalog/pricing-catalog-controllers/superadmin-plans-pricing-catalog-http.boundary.ts';
import {SuperadminPlansPromotionsHttpBoundary} from './plans-promotions/promotions-controllers/superadmin-plans-promotions-http.boundary.ts';
import {bindSuperadminPlansPricingCatalogRuntime,type PlanRuntimeConfiguration} from './plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-runtime.factory.ts';
import {bindSuperadminPlansPromotionsRuntime,type PromotionRuntimeConfiguration} from './plans-promotions/promotions-services/superadmin-plans-promotions-runtime.factory.ts';
import type {PlanDependencyEvidence} from './plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-activation.service.ts';
export interface PlansModuleConfiguration{readonly identity:PlatformTokenConfig;readonly rate:{namespace:string;read:RateTier;write:RateTier};readonly catalog:PlanRuntimeConfiguration;readonly promotions:PromotionRuntimeConfiguration}
@Module({})
export class SuperadminPlansModule {
 static async register(source:DataSource,jwt:JwtVerifyPort,client:IoredisCommandClient,config:PlansModuleConfiguration,dependency:PlanDependencyEvidence,reportLeaseIssue:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void):Promise<DynamicModule>{
  if(config.catalog.masterDatabase!==config.promotions.masterDatabase||config.catalog.command.scopeKey!==config.promotions.command.scopeKey||config.catalog.redis.namespace!==config.promotions.redis.namespace)throw Error('PLANS.HOST.CONFIG_MISMATCH');
  const redis=new CoreIoredisCommandAdapter(client);
  const identity=new CorePlatformAccessTokenService(jwt,config.identity),request=new CorePlatformRequestService(identity,new CorePlatformRateLimitService(redis,config.rate));
  const catalog=await bindSuperadminPlansPricingCatalogRuntime(source,identity,redis,config.catalog,reportLeaseIssue,dependency),promotions=await bindSuperadminPlansPromotionsRuntime(source,identity,redis,config.promotions,reportLeaseIssue);
  return {module:SuperadminPlansModule,imports:[SuperadminPlansPricingCatalogModule.register(new SuperadminPlansPricingCatalogHttpBoundary(request,catalog.queries,catalog.commands),identity),SuperadminPlansPromotionsModule.register(new SuperadminPlansPromotionsHttpBoundary(request,promotions.queries,promotions.commands),identity)]};
 }
}
