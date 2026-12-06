// RESPONSIBILITY: Bind existing read service to verified platform permission evidence.
// Two authorization checks use separate short transactions; never nest a pool lease during business reads.
import type {CorePlatformCommandPolicyService} from '../../../../../core/authorization/services/core-platform-command-policy.service.ts';
import {uuid,own,type PromotionSnapshot} from '../promotions-domain/superadmin-plans-promotions-snapshot.domain.ts';
import type {PromotionPage} from '../promotions-repositories/superadmin-plans-promotions-read.repository.ts';
import {SuperadminPlansPromotionsReadService,type PromotionAuthority,type MasterPromotionSource} from './superadmin-plans-promotions-read.service.ts';
import type {WriteTransaction} from '../promotions-repositories/superadmin-plans-promotions-write.repository.ts';
import type {NumberedPage} from '../../../../../core/types/pagination.types.ts';
interface VerifiedReadSource extends MasterPromotionSource {
 transaction<T>(isolation:'REPEATABLE READ',work:(tx:WriteTransaction)=>Promise<T>):Promise<T>;
}
interface ReadRequest {readonly actorId:string;readonly accessToken:string;}
export class SuperadminPlansPromotionsQueryActivationService {
 private readonly listPermission:string;private readonly detailPermission:string;
 constructor(private readonly source:VerifiedReadSource,private readonly masterDatabase:string,private readonly policy:Pick<CorePlatformCommandPolicyService,'authorize'>,config:{readonly listPermission:string;readonly detailPermission:string}){
  const valid=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(x);
  if(!valid(config.listPermission)||!valid(config.detailPermission))throw Error('PROMOTIONS.QUERY.CONFIG_INVALID');
  this.listPermission=config.listPermission;this.detailPermission=config.detailPermission;
 }
 private bind(request:ReadRequest):SuperadminPlansPromotionsReadService {
  const actorId=own(request,'actorId','PROMOTIONS.QUERY.FORBIDDEN'),token=own(request,'accessToken','PROMOTIONS.QUERY.FORBIDDEN');
  if(!uuid(actorId)||typeof token!=='string'||token.length===0||token.length>16384||!this.source.isInitialized||this.source.options.type!=='postgres'||this.source.options.database!==this.masterDatabase)throw Error('PROMOTIONS.QUERY.FORBIDDEN');
  const authority:PromotionAuthority={authorize:async(operation,id)=>{
   const result=await this.source.transaction('REPEATABLE READ',async tx=>{
    if(tx.queryRunner?.isTransactionActive!==true)throw Error('PROMOTIONS.QUERY.TRANSACTION_REQUIRED');
    await tx.query('SET TRANSACTION READ ONLY');
    const grant=await this.policy.authorize(tx,token,operation==='READ_PROMOTIONS'?this.listPermission:this.detailPermission,false);
    if(tx.queryRunner?.isTransactionActive!==true||grant.actorId!==actorId)throw Error('PROMOTIONS.QUERY.FORBIDDEN');
    return Object.freeze({actorId,allowed:true,promotionId:id});
   });
   return result;
  }};
  return new SuperadminPlansPromotionsReadService(this.source,this.masterDatabase,authority);
 }
 async list(request:ReadRequest,input:unknown={}):Promise<PromotionPage>{return this.bind(request).list(input);}
 async listPage(request:ReadRequest,input:unknown={}):Promise<NumberedPage<PromotionSnapshot>>{return this.bind(request).listPage(input);}
 async detail(request:ReadRequest,id:unknown):Promise<PromotionSnapshot|null>{return this.bind(request).detail(id);}
}
