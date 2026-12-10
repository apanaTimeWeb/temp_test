// RESPONSIBILITY: Owner-local read-only queries of the registered MASTER_DB promotions table.
// FLOW: SuperadminPlansPromotionsQueryActivationService | SuperadminPlansPromotionsReadService -> SuperadminPlansPromotionsReadRepository -> PostgreSQL (superadmin_saas_promotions)

import { InternalServerErrorException } from '@nestjs/common';

import {buildPaginationMeta,parseNumberedPage} from '@/core/utils/pagination.utils.js';

import {mapPromotion,own,page,uuid,type PromotionSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';

import type {NumberedPage} from '@/core/types/pagination.types.js';

export interface PromotionQuery {query(sql:string,parameters?:unknown[]):Promise<unknown>}
export interface PromotionPage {readonly items:readonly PromotionSnapshot[];readonly nextAfterId:string|null;}
const columns='id::text AS id,code,description,active,discount_kind,discount_amount_minor::text AS discount_amount_minor,currency,discount_percent::text AS discount_percent,expires_at,max_uses,revision';
const guard="deleted_at IS NULL AND current_database()=$1 AND current_setting('transaction_read_only',true)='on' AND current_setting('transaction_isolation',true)='repeatable read'";
/**
 * superadmin-plans-promotions-read.repository implementation.
 */
export class SuperadminPlansPromotionsReadRepository {
 constructor(private readonly masterDatabase:string){if(!/^[a-z][a-z0-9_]{0,62}$/.test(masterDatabase))throw new InternalServerErrorException('PROMOTIONS.DATABASE.CONFIG_INVALID');}
 private async verify(q:PromotionQuery):Promise<void>{const r=await q.query("SELECT current_database() AS database_name,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation");if(!Array.isArray(r)||r.length!==1||own(r[0],'database_name')!==this.masterDatabase||own(r[0],'read_only')!=='on'||own(r[0],'isolation')!=='repeatable read')throw new InternalServerErrorException('PROMOTIONS.DATABASE.IDENTITY_MISMATCH');}
 async list(q:PromotionQuery,input:unknown):Promise<PromotionPage>{const f=page(input);await this.verify(q);const rows=await q.query(`SELECT ${columns} FROM public.superadmin_saas_promotions WHERE ${guard} AND ($2::uuid IS NULL OR id>$2::uuid) ORDER BY id ASC LIMIT $3`,[this.masterDatabase,f.afterId,f.limit+1]);if(!Array.isArray(rows)||rows.length>f.limit+1)throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');const items:PromotionSnapshot[]=[];let prev=f.afterId;for(let i=0;i<rows.length;i++){const d=Object.getOwnPropertyDescriptor(rows,String(i));if(!d||!('value'in d))throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');const row=mapPromotion(d.value);if(prev!==null&&row.id<=prev)throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');prev=row.id;items.push(row);}const more=items.length>f.limit;if(more)items.pop();return Object.freeze({items:Object.freeze(items),nextAfterId:more?items[items.length-1].id:null});}
 async listPage(q:PromotionQuery,input:unknown):Promise<NumberedPage<PromotionSnapshot>>{
  const f=parseNumberedPage(input);await this.verify(q);
  const count=await q.query(`SELECT count(*)::text AS total FROM public.superadmin_saas_promotions WHERE ${guard}`,[this.masterDatabase]);
  if(!Array.isArray(count)||count.length!==1)throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
  const raw=own(count[0],'total');if(typeof raw!=='string'||!/^(0|[1-9][0-9]*)$/.test(raw)||raw.length>16||BigInt(raw)>BigInt(Number.MAX_SAFE_INTEGER))throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
  const total=Number(raw),meta=buildPaginationMeta(total,f.page,f.limit);
  const rows=await q.query(`SELECT ${columns} FROM public.superadmin_saas_promotions WHERE ${guard} ORDER BY id ASC LIMIT $2 OFFSET $3`,[this.masterDatabase,f.limit,f.offset]);
  if(!Array.isArray(rows)||rows.length!==Math.min(f.limit,Math.max(0,total-f.offset)))throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
  const items:PromotionSnapshot[]=[];let previous='';for(const row of rows){const item=mapPromotion(row);if(item.id<=previous)throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');previous=item.id;items.push(item);}
  return Object.freeze({items:Object.freeze(items),meta});
 }
 async find(q:PromotionQuery,id:unknown):Promise<PromotionSnapshot|null>{if(!uuid(id))throw new InternalServerErrorException('PROMOTIONS.ID.INVALID');await this.verify(q);const rows=await q.query(`SELECT ${columns} FROM public.superadmin_saas_promotions WHERE ${guard} AND id=$2::uuid LIMIT 2`,[this.masterDatabase,id]);if(!Array.isArray(rows)||rows.length>1)throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');if(!rows.length)return null;const d=Object.getOwnPropertyDescriptor(rows,'0');if(!d||!('value'in d))throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');const row=mapPromotion(d.value);if(row.id!==id)throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');return row;}
}
