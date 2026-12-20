// RESPONSIBILITY: Candidate HTTP boundary for owner-local Plans queries and mutations.
// FLOW: SuperadminPlansPromotionsCommandController | SuperadminPlansPromotionsQueryController -> SuperadminPlansPromotionsHttpBoundary

// Bound only by an approved host; authentication is repeated inside existing DB-backed services.

import { HttpStatus, InternalServerErrorException } from '@nestjs/common';

import {apiFailure} from '@/core/http/services/core-api-error.service.js';
import {newRequestId,CorePlatformRequestService} from '@/core/http/services/core-platform-request.service.js';
import {parseNumberedPage} from '@/core/utils/pagination.utils.js';

import {parsePromotionWireDraft,parsePromotionIfMatch} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-transport.domain.js';
import {mapPromotionSnapshotToDomain} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-mappers/superadmin-plans-promotions-promotion.mapper.js';
import {mapPromotionsToRagMarkdown} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-mappers/superadmin-plans-promotions-rag.mapper.js';
import {uuid} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';

import type {ApiResponse} from '@/core/types/api-response.types.js';
import type {SuperadminPlansPromotionsActivationService} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-activation.service.js';
import type {SuperadminPlansPromotionsQueryActivationService} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-query-activation.service.js';
import type {PromotionSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';

interface Headers {readonly authorization:unknown;readonly peerIp:unknown;readonly idempotencyKey?:unknown;readonly ifMatch?:unknown}
interface HttpResult {readonly statusCode:number;readonly headers:Readonly<Record<string,string>>;readonly body:ApiResponse<unknown>}
const headerKey=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export class SuperadminPlansPromotionsHttpBoundary {
 constructor(private readonly request:CorePlatformRequestService,private readonly queries:Pick<SuperadminPlansPromotionsQueryActivationService,'listPage'|'detail'>,private readonly commands:Pick<SuperadminPlansPromotionsActivationService,'create'|'replace'>){}
 private async handle(headers:Headers,tier:'read'|'write',work:(context:Awaited<ReturnType<CorePlatformRequestService['authenticate']>>)=>Promise<HttpResult>):Promise<HttpResult>{
  const requestId=newRequestId();try{const context=await this.request.authenticate(headers.authorization,headers.peerIp,requestId,tier);return await work(context);}catch(error){const body=apiFailure(error,requestId);return Object.freeze({statusCode:body.statusCode,headers:Object.freeze({'Cache-Control':'no-store','X-Request-Id':requestId}),body});}
 }
 async list(headers:Headers,query:unknown={}):Promise<HttpResult>{return this.handle(headers,'read',async (context):Promise<HttpResult>=>{
  if(!query||typeof query!=='object'||Array.isArray(query)||![Object.prototype,null].includes(Object.getPrototypeOf(query)))throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  const pageInput:Record<string,unknown>={};let format:'json'|'rag'='json';
  for(const key of Reflect.ownKeys(query)){
   const descriptor=Object.getOwnPropertyDescriptor(query,key);
   if(!descriptor||!('value' in descriptor))throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
   if(key==='format'){if(descriptor.value!=='json'&&descriptor.value!=='rag')throw new InternalServerErrorException('VALIDATION.DTO.FAILED');format=descriptor.value;}
   else if(key==='page'||key==='limit')pageInput[key]=descriptor.value;
   else throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  }
  const f=parseNumberedPage(pageInput),page=await this.queries.listPage(context,{page:f.page,limit:f.limit});
  if(format==='rag'){const markdown=mapPromotionsToRagMarkdown(page.items.map(item=>mapPromotionSnapshotToDomain(item)));return {statusCode:HttpStatus.OK,headers:{'Cache-Control':'no-store','X-Request-Id':context.requestId,'X-Content-Format':'rag-markdown'},body:{success:true,message:'OK',data:markdown,meta:page.meta,requestId:context.requestId,statusCode:HttpStatus.OK}};}
  return {statusCode:HttpStatus.OK,headers:{'Cache-Control':'no-store','X-Request-Id':context.requestId},body:{success:true,message:'OK',data:page.items,meta:page.meta,requestId:context.requestId,statusCode:HttpStatus.OK}};
 });}
 async detail(headers:Headers,id:unknown):Promise<HttpResult>{return this.handle(headers,'read',async context=>{
  if(!uuid(id))throw new InternalServerErrorException('VALIDATION.DTO.FAILED');const row=await this.queries.detail(context,id);if(row===null)throw new InternalServerErrorException('PLANS.RESOURCE.NOT_FOUND');
  return {statusCode:HttpStatus.OK,headers:{'Cache-Control':'no-store','X-Request-Id':context.requestId,ETag:'"'+row.revision+'"'},body:{success:true,message:'OK',data:row,requestId:context.requestId,statusCode:HttpStatus.OK}};
 });}
 async create(headers:Headers,input:unknown):Promise<HttpResult>{return this.mutation(headers,null,input);}
 async replace(headers:Headers,id:unknown,input:unknown):Promise<HttpResult>{return this.mutation(headers,id,input,true);}
 private async mutation(headers:Headers,id:unknown,input:unknown,replace=false):Promise<HttpResult>{return this.handle(headers,'write',async context=>{
  const key=headers.idempotencyKey;if(typeof key!=='string'||!headerKey.test(key))throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  if(replace){if(!uuid(id))throw new InternalServerErrorException('VALIDATION.DTO.FAILED');parsePromotionIfMatch(headers.ifMatch);}else if(headers.ifMatch!==undefined)throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  // Validate entire transport before entering the owner command. Do not reconstruct money or nullable fields.
  parsePromotionWireDraft(input);
  const result=replace?await this.commands.replace(context,id,headers.ifMatch,key,input):await this.commands.create(context,key,input);
  // Owner replay policy already validates the complete snapshot and canonical body. Preserve original requestId/status.
  const body=result.value.body as unknown as ApiResponse<PromotionSnapshot>;
  if(!body.success||!uuid(body.requestId)||body.statusCode!==result.value.statusCode||typeof body.data?.revision!=='number'||(result.replayed?result.cacheHeader!=='IDEMPOTENCY_HIT':result.cacheHeader!==null))throw new InternalServerErrorException('SYSTEM.RESPONSE.INVALID');
  return {statusCode:result.value.statusCode,headers:{'Cache-Control':'no-store','X-Request-Id':body.requestId,ETag:'"'+body.data.revision+'"',...(result.cacheHeader?{'X-Cache':result.cacheHeader}:{})},body};
 });}
}
