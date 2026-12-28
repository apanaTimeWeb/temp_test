// RESPONSIBILITY: Explicit application root for the Plans host only; no unrelated module activation.
import {Module,type DynamicModule,type Type} from '@nestjs/common';
import {ConfigModule} from '@nestjs/config';
import {APP_GUARD} from '@nestjs/core';
import {TypeOrmModule} from '@nestjs/typeorm';
import type {DataSource} from 'typeorm';
import {BackendAdminModule} from '@/backend-admin/backend-admin.module.js';
import {BackendManagerModule} from '@/backend-manager/backend-manager.module.js';
import {BackendPublicAuthModule} from '@/backend-public-auth/backend-public-auth.module.js';
import {BackendSuperadminModule} from '@/backend-superadmin/backend-superadmin.module.js';
import {CoreAuthorizationModule} from '@/core/authorization/core-authorization.module.js';
import {CoreFeatureGovernanceModule} from '@/core/feature-governance/core-feature-governance.module.js';
import {CoreRateLimitModule} from '@/core/http/core-rate-limit.module.js';
import {CoreMustChangePasswordGuard} from '@/core/http/guards/core-must-change-password.guard.js';
import type {CorePlatformRateLimitService} from '@/core/http/services/core-platform-rate-limit.service.js';
import type {CoreAuthCachePort} from '@/core/authorization/services/core-auth-cache.port.js';
import type {ManagerIdempotencyLeasePort} from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import type {ManagerSystemStatusProbePort} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support.service.js';
import {CoreHostHealthController} from '@/core/host/controllers/core-host-health.controller.js';
import {readPlansHostConfig} from '@/core/host/config/core-plans-host.config.js';
import {CoreHostReadinessService} from '@/core/host/services/core-host-readiness.service.js';
import {CoreWhatsappWebhookController} from '@/core/notifications/controllers/core-whatsapp-webhook.controller.js';
import {CoreWhatsappWebhookService} from '@/core/notifications/services/core-whatsapp-webhook.service.js';
@Module({})
export class AppModule {
 static register(source:DataSource,plans:DynamicModule,readiness:CoreHostReadinessService,libraries?:DynamicModule,publicAuth:DynamicModule|Type<unknown>=BackendPublicAuthModule,admin:DynamicModule|Type<unknown>=BackendAdminModule,manager:DynamicModule|Type<unknown>=BackendManagerModule,superadmin:DynamicModule|Type<unknown>=BackendSuperadminModule,authCache?:CoreAuthCachePort,managerIdempotencyLease?:ManagerIdempotencyLeasePort,managerSystemStatusProbe?:ManagerSystemStatusProbePort,rateLimitService?:CorePlatformRateLimitService):DynamicModule {
  if(!source.isInitialized||source.options.type!=='postgres')throw Error('HOST.DATABASE.UNAVAILABLE');
  const resolvedManager = manager === BackendManagerModule && (managerIdempotencyLease || managerSystemStatusProbe) ? BackendManagerModule.register(managerIdempotencyLease, managerSystemStatusProbe) : manager;
  return {module:AppModule,imports:[ConfigModule.forRoot({isGlobal:true,ignoreEnvFile:true,cache:true,validate:env=>{readPlansHostConfig(env);return env;}}),TypeOrmModule.forRootAsync({useFactory:()=>source.options,dataSourceFactory:async()=>source}),CoreAuthorizationModule.register(authCache),CoreFeatureGovernanceModule,...(rateLimitService?[CoreRateLimitModule.register(rateLimitService)]:[]),plans,...(libraries?[libraries]:[]),publicAuth,admin,resolvedManager,superadmin],controllers:[CoreHostHealthController,CoreWhatsappWebhookController],providers:[{provide:CoreHostReadinessService,useValue:readiness},{provide:APP_GUARD,useClass:CoreMustChangePasswordGuard},CoreWhatsappWebhookService]};
 }
}
