// RESPONSIBILITY: Internal plan catalog reads, not a public HTTP authorization contract.
// FLOW: SuperadminPlansPricingCatalogQueryActivationService -> SuperadminPlansPricingCatalogReadService -> MasterCatalogSource | CatalogAuthority

import { InternalServerErrorException } from '@nestjs/common';

import {parseNumberedPage} from '@/core/utils/pagination.utils.js';

import {page,uuid,own,type PlanSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.js';
import {SuperadminPlansPricingCatalogReadRepository,type CatalogQuery,type CatalogResult} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-read.repository.js';
import type {PlanListFilters,PricingCatalogSummary} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-summary.helpers.js';

import type {NumberedPage} from '@/core/types/pagination.types.js';

export interface CatalogAuthority {authorize(operation:'READ_CATALOG'|'READ_PLAN',planId?:string):Promise<unknown>;}
export interface MasterCatalogSource {readonly isInitialized:boolean;readonly options:{readonly type:string;readonly database?:unknown};transaction<T>(isolation:'REPEATABLE READ',work:(q:CatalogQuery)=>Promise<T>):Promise<T>;}
/**
 * superadmin-plans-pricing-catalog-read.service implementation.
 */
export class SuperadminPlansPricingCatalogReadService {
 private readonly repository:SuperadminPlansPricingCatalogReadRepository;
 constructor(private readonly source:MasterCatalogSource,private readonly masterDatabase:string,private readonly authority:CatalogAuthority){this.repository=new SuperadminPlansPricingCatalogReadRepository(masterDatabase);}
 private async read<T>(operation:'READ_CATALOG'|'READ_PLAN',id:string|undefined,work:(q:CatalogQuery)=>Promise<T>):Promise<T>{
  const authorize=async()=>{const grant=await this.authority.authorize(operation,id),e='PLANS.READ.FORBIDDEN';const actor=own(grant,'actorId',e);if(!uuid(actor)||own(grant,'allowed',e)!==true||(id!==undefined&&own(grant,'planId',e)!==id))throw new InternalServerErrorException(e);return actor;};
  const actor=await authorize();if(!this.source.isInitialized||this.source.options.type!=='postgres'||this.source.options.database!==this.masterDatabase)throw new InternalServerErrorException('PLANS.DATABASE.SOURCE_INVALID');
  const result=await this.source.transaction('REPEATABLE READ',async q=>{await q.query('SET TRANSACTION READ ONLY');return work(q);});
  if(await authorize()!==actor)throw new InternalServerErrorException('PLANS.READ.FORBIDDEN');return result;
 }
 async list(input:unknown={}):Promise<CatalogResult>{const f=page(input);return this.read('READ_CATALOG',undefined,q=>this.repository.list(q,f));}
 async listPage(input:unknown={},filters?:PlanListFilters):Promise<NumberedPage<PlanSnapshot>>{const f=parseNumberedPage(input);return this.read('READ_CATALOG',undefined,q=>this.repository.listPage(q,{page:f.page,limit:f.limit},filters));}
 async summary():Promise<PricingCatalogSummary>{return this.read('READ_CATALOG',undefined,q=>this.repository.getSummary(q));}
 async detail(id:unknown):Promise<PlanSnapshot|null>{if(!uuid(id))throw new InternalServerErrorException('PLANS.ID.INVALID');return this.read('READ_PLAN',id,q=>this.repository.find(q,id));}
}
