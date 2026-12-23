// RESPONSIBILITY: Candidate HTTP boundary for owner-local Plans queries and mutations.
// FLOW: SuperadminPlansPricingCatalogCommandController | SuperadminPlansPricingCatalogQueryController -> SuperadminPlansPricingCatalogHttpBoundary

// Bound only by an approved host; authentication is repeated inside existing DB-backed services.

import { HttpStatus, InternalServerErrorException } from '@nestjs/common';

import {apiFailure} from '@/core/http/services/core-api-error.service.js';
import {newRequestId,CorePlatformRequestService} from '@/core/http/services/core-platform-request.service.js';
import {parseNumberedPage} from '@/core/utils/pagination.utils.js';

import {parsePlanWireDraft,parsePlanIfMatch,parsePlanReadProjection} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-transport.domain.js';
import {mapPlanSnapshotToDomain} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-mappers/superadmin-plans-pricing-catalog-pricing-plan.mapper.js';
import {mapPricingPlansToRagMarkdown} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-mappers/superadmin-plans-pricing-catalog-rag.mapper.js';
import {uuid} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.js';

import type {ApiResponse} from '@/core/types/api-response.types.js';
import type {SuperadminPlansPricingCatalogActivationService} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-activation.service.js';
import type {SuperadminPlansPricingCatalogQueryActivationService} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-query-activation.service.js';
import type {PlanSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.js';
import type {PricingCatalogSummary} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-summary.helpers.js';

interface Headers {readonly authorization:unknown;readonly peerIp:unknown;readonly idempotencyKey?:unknown;readonly ifMatch?:unknown}
interface HttpResult {readonly statusCode:number;readonly headers:Readonly<Record<string,string>>;readonly body:ApiResponse<unknown>|string}
const headerKey=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export class SuperadminPlansPricingCatalogHttpBoundary {
 constructor(private readonly request:CorePlatformRequestService,private readonly queries:Pick<SuperadminPlansPricingCatalogQueryActivationService,'listPage'|'detail'>&Partial<Pick<SuperadminPlansPricingCatalogQueryActivationService,'summary'>>,private readonly commands:Pick<SuperadminPlansPricingCatalogActivationService,'create'|'replace'>,private readonly onCatalogChanged?:()=>Promise<void>){}
 private async handle(headers:Headers,tier:'read'|'write',work:(context:Awaited<ReturnType<CorePlatformRequestService['authenticate']>>)=>Promise<HttpResult>):Promise<HttpResult>{
  const requestId=newRequestId();try{const context=await this.request.authenticate(headers.authorization,headers.peerIp,requestId,tier);return await work(context);}catch(error){const body=apiFailure(error,requestId);return Object.freeze({statusCode:body.statusCode,headers:Object.freeze({'Cache-Control':'no-store','X-Request-Id':requestId}),body});}
 }
 async list(headers:Headers,query:unknown={}):Promise<HttpResult>{return this.handle(headers,'read',async (context):Promise<HttpResult>=>{
  const projection=parsePlanReadProjection(query,true);
  const f=parseNumberedPage(projection.query);
  const hasFilters=Boolean(projection.filters.search||projection.filters.tierType);
  const page=hasFilters?await this.queries.listPage(context,{page:f.page,limit:f.limit},projection.filters):await this.queries.listPage(context,{page:f.page,limit:f.limit});
  if(projection.format==='rag')return {statusCode:HttpStatus.OK,headers:{'Cache-Control':'no-store','X-Request-Id':context.requestId,'Content-Type':'text/markdown; charset=utf-8'},body:mapPricingPlansToRagMarkdown(page.items.map(mapPlanSnapshotToDomain))};
  const summary:PricingCatalogSummary|undefined=typeof this.queries.summary==='function'?await this.queries.summary(context):undefined;
  return {statusCode:HttpStatus.OK,headers:{'Cache-Control':'no-store','X-Request-Id':context.requestId},body:{success:true,message:'OK',data:page.items,meta:page.meta,...(summary?{summary}:{}),requestId:context.requestId,statusCode:HttpStatus.OK}};
 });}
 async detail(headers:Headers,id:unknown,query:unknown={}):Promise<HttpResult>{return this.handle(headers,'read',async (context):Promise<HttpResult>=>{
  const projection=parsePlanReadProjection(query,false);
  if(!uuid(id))throw new InternalServerErrorException('VALIDATION.DTO.FAILED');const row=await this.queries.detail(context,id);if(row===null)throw new InternalServerErrorException('PLANS.RESOURCE.NOT_FOUND');
  if(projection.format==='rag')return {statusCode:HttpStatus.OK,headers:{'Cache-Control':'no-store','X-Request-Id':context.requestId,ETag:'"'+row.revision+'"','Content-Type':'text/markdown; charset=utf-8'},body:mapPricingPlansToRagMarkdown([mapPlanSnapshotToDomain(row)])};
  return {statusCode:HttpStatus.OK,headers:{'Cache-Control':'no-store','X-Request-Id':context.requestId,ETag:'"'+row.revision+'"'},body:{success:true,message:'OK',data:row,requestId:context.requestId,statusCode:HttpStatus.OK}};
 });}
 async create(headers:Headers,input:unknown):Promise<HttpResult>{return this.mutation(headers,null,input);}
 async replace(headers:Headers,id:unknown,input:unknown):Promise<HttpResult>{return this.mutation(headers,id,input,true);}
 private async mutation(headers:Headers,id:unknown,input:unknown,replace=false):Promise<HttpResult>{return this.handle(headers,'write',async context=>{
  const key=headers.idempotencyKey;if(typeof key!=='string'||!headerKey.test(key))throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  if(replace){if(!uuid(id))throw new InternalServerErrorException('VALIDATION.DTO.FAILED');parsePlanIfMatch(headers.ifMatch);}else if(headers.ifMatch!==undefined)throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  // Validate entire transport before entering the owner command. Do not reconstruct money or nullable fields.
  parsePlanWireDraft(input);
  const result=replace?await this.commands.replace(context,id,headers.ifMatch,key,input):await this.commands.create(context,key,input);
  // Owner replay policy already validates the complete snapshot and canonical body. Preserve original requestId/status.
  const body=result.value.body as unknown as ApiResponse<PlanSnapshot>;
  if(!body.success||!uuid(body.requestId)||body.statusCode!==result.value.statusCode||typeof body.data?.revision!=='number'||(result.replayed?result.cacheHeader!=='IDEMPOTENCY_HIT':result.cacheHeader!==null))throw new InternalServerErrorException('SYSTEM.RESPONSE.INVALID');
  if(replace&&!result.replayed&&this.onCatalogChanged)await this.onCatalogChanged();
  return {statusCode:result.value.statusCode,headers:{'Cache-Control':'no-store','X-Request-Id':body.requestId,ETag:'"'+body.data.revision+'"',...(result.cacheHeader?{'X-Cache':result.cacheHeader}:{})},body};
 });}
}
