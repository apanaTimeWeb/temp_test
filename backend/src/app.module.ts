// RESPONSIBILITY: Explicit application root for the Plans host only; no unrelated module activation.
import {Module,type DynamicModule,type Type} from '@nestjs/common';
import {ConfigModule} from '@nestjs/config';
import {TypeOrmModule} from '@nestjs/typeorm';
import type {DataSource} from 'typeorm';
import {BackendAdminModule} from '@/backend-admin/backend-admin.module.js';
import {BackendManagerModule} from '@/backend-manager/backend-manager.module.js';
import {BackendPublicAuthModule} from '@/backend-public-auth/backend-public-auth.module.js';
import {CoreHostHealthController} from '@/core/host/controllers/core-host-health.controller.js';
import {readPlansHostConfig} from '@/core/host/config/core-plans-host.config.js';
import {CoreHostReadinessService} from '@/core/host/services/core-host-readiness.service.js';
@Module({})
export class AppModule {
 static register(source:DataSource,plans:DynamicModule,readiness:CoreHostReadinessService,libraries?:DynamicModule,publicAuth:DynamicModule|Type<unknown>=BackendPublicAuthModule,admin:DynamicModule|Type<unknown>=BackendAdminModule,manager:DynamicModule|Type<unknown>=BackendManagerModule):DynamicModule {
  if(!source.isInitialized||source.options.type!=='postgres')throw Error('HOST.DATABASE.UNAVAILABLE');
  return {module:AppModule,imports:[ConfigModule.forRoot({ignoreEnvFile:true,cache:true,validate:env=>{readPlansHostConfig(env);return env;}}),TypeOrmModule.forRootAsync({useFactory:()=>source.options,dataSourceFactory:async()=>source}),plans,...(libraries?[libraries]:[]),publicAuth,admin,manager],controllers:[CoreHostHealthController],providers:[{provide:CoreHostReadinessService,useValue:readiness}]};
 }
}
