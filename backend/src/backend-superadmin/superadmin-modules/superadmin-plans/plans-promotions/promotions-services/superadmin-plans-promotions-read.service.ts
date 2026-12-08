// RESPONSIBILITY: Internal promotion reads; no public route, pricing mutation, or redemption.
import {own,page,uuid,type PromotionSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';
import {SuperadminPlansPromotionsReadRepository,type PromotionQuery,type PromotionPage} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-read.repository.js';
import {parseNumberedPage} from '@/core/utils/pagination.utils.js';
import type {NumberedPage} from '@/core/types/pagination.types.js';
export interface PromotionAuthority {authorize(operation:'READ_PROMOTIONS'|'READ_PROMOTION',id?:string):Promise<unknown>}
export interface MasterPromotionSource {readonly isInitialized:boolean;readonly options:{readonly type:string;readonly database?:unknown};transaction<T>(isolation:'REPEATABLE READ',work:(q:PromotionQuery)=>Promise<T>):Promise<T>}
export class SuperadminPlansPromotionsReadService {
 private readonly repository:SuperadminPlansPromotionsReadRepository;
 constructor(private readonly source:MasterPromotionSource,private readonly masterDatabase:string,private readonly authority:PromotionAuthority){this.repository=new SuperadminPlansPromotionsReadRepository(masterDatabase);}
 private async read<T>(op:'READ_PROMOTIONS'|'READ_PROMOTION',id:string|undefined,work:(q:PromotionQuery)=>Promise<T>):Promise<T>{
  const authorize=async()=>{const grant=await this.authority.authorize(op,id),err='PROMOTIONS.READ.FORBIDDEN',actor=own(grant,'actorId',err);if(!uuid(actor)||own(grant,'allowed',err)!==true||(id!==undefined&&own(grant,'promotionId',err)!==id))throw Error(err);return actor;};
  const actor=await authorize();if(!this.source.isInitialized||this.source.options.type!=='postgres'||this.source.options.database!==this.masterDatabase)throw Error('PROMOTIONS.DATABASE.SOURCE_INVALID');
  // Authorization may itself use the master pool. Never call it while holding a connection.
  const result=await this.source.transaction('REPEATABLE READ',async q=>{await q.query('SET TRANSACTION READ ONLY');return work(q);});
  if(await authorize()!==actor)throw Error('PROMOTIONS.READ.FORBIDDEN');return result;
 }
 async list(input:unknown={}):Promise<PromotionPage>{const f=page(input);return this.read('READ_PROMOTIONS',undefined,q=>this.repository.list(q,f));}
 async listPage(input:unknown={}):Promise<NumberedPage<PromotionSnapshot>>{const f=parseNumberedPage(input);return this.read('READ_PROMOTIONS',undefined,q=>this.repository.listPage(q,{page:f.page,limit:f.limit}));}
 async detail(id:unknown):Promise<PromotionSnapshot|null>{if(!uuid(id))throw Error('PROMOTIONS.ID.INVALID');return this.read('READ_PROMOTION',id,q=>this.repository.find(q,id));}
}
