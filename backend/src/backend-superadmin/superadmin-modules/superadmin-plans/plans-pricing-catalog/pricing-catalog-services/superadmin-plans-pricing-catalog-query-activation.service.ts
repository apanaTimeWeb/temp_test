// RESPONSIBILITY: Bind existing read service to verified platform permission evidence.
// FLOW: SuperadminPlansPricingCatalogHttpBoundary | superadmin-plans-pricing-catalog-runtime.factory.ts -> SuperadminPlansPricingCatalogQueryActivationService -> VerifiedReadSource | CorePlatformCommandPolicyService

// Two authorization checks use separate short transactions; never nest a pool lease during business reads.

import { InternalServerErrorException } from '@nestjs/common';

import {uuid,own,type PlanSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.js';
import {SuperadminPlansPricingCatalogReadService,type CatalogAuthority,type MasterCatalogSource} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-read.service.js';

import type {CorePlatformCommandPolicyService} from '@/core/authorization/services/core-platform-command-policy.service.js';
import type {CatalogResult} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-read.repository.js';
import type {PlanListFilters,PricingCatalogSummary} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-summary.helpers.js';
import type {WriteTransaction} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-write.repository.js';
import type {NumberedPage} from '@/core/types/pagination.types.js';

interface VerifiedReadSource extends MasterCatalogSource {
 transaction<T>(isolation:'REPEATABLE READ',work:(tx:WriteTransaction)=>Promise<T>):Promise<T>;
}
interface ReadRequest {readonly actorId:string;readonly accessToken:string;}
/**
 * superadmin-plans-pricing-catalog-query-activation.service implementation.
 */
export class SuperadminPlansPricingCatalogQueryActivationService {
 private readonly listPermission:string;private readonly detailPermission:string;
 constructor(private readonly source:VerifiedReadSource,private readonly masterDatabase:string,private readonly policy:Pick<CorePlatformCommandPolicyService,'authorize'>,config:{readonly listPermission:string;readonly detailPermission:string}){
  const valid=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(x);
  if(!valid(config.listPermission)||!valid(config.detailPermission))throw new InternalServerErrorException('PLANS.QUERY.CONFIG_INVALID');
  this.listPermission=config.listPermission;this.detailPermission=config.detailPermission;
 }
 private bind(request:ReadRequest):SuperadminPlansPricingCatalogReadService {
  const actorId=own(request,'actorId','PLANS.QUERY.FORBIDDEN'),token=own(request,'accessToken','PLANS.QUERY.FORBIDDEN');
  if(!uuid(actorId)||typeof token!=='string'||token.length===0||token.length>16384||!this.source.isInitialized||this.source.options.type!=='postgres'||this.source.options.database!==this.masterDatabase)throw new InternalServerErrorException('PLANS.QUERY.FORBIDDEN');
  const authority:CatalogAuthority={authorize:async(operation,id)=>{
   const result=await this.source.transaction('REPEATABLE READ',async tx=>{
    if(tx.queryRunner?.isTransactionActive!==true)throw new InternalServerErrorException('PLANS.QUERY.TRANSACTION_REQUIRED');
    await tx.query('SET TRANSACTION READ ONLY');
    const grant=await this.policy.authorize(tx,token,operation==='READ_CATALOG'?this.listPermission:this.detailPermission,false);
    if(tx.queryRunner?.isTransactionActive!==true||grant.actorId!==actorId)throw new InternalServerErrorException('PLANS.QUERY.FORBIDDEN');
    return Object.freeze({actorId,allowed:true,planId:id});
   });
   return result;
  }};
  return new SuperadminPlansPricingCatalogReadService(this.source,this.masterDatabase,authority);
 }
 async list(request:ReadRequest,input:unknown={}):Promise<CatalogResult>{return this.bind(request).list(input);}
 async listPage(request:ReadRequest,input:unknown={},filters?:PlanListFilters):Promise<NumberedPage<PlanSnapshot>>{return this.bind(request).listPage(input,filters);}
 async summary(request:ReadRequest):Promise<PricingCatalogSummary>{return this.bind(request).summary();}
 async detail(request:ReadRequest,id:unknown):Promise<PlanSnapshot|null>{return this.bind(request).detail(id);}
}
