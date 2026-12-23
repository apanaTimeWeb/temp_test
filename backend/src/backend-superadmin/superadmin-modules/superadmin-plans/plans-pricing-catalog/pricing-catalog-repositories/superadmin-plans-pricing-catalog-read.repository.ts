// RESPONSIBILITY: Owner-local reads of registered MASTER_DB pricing plan rows, never tenant or sibling DDL.
// FLOW: SuperadminPlansPricingCatalogQueryActivationService | SuperadminPlansPricingCatalogReadService -> SuperadminPlansPricingCatalogReadRepository -> PostgreSQL (superadmin_saas_plans)

import { InternalServerErrorException } from '@nestjs/common';

import {buildPaginationMeta,parseNumberedPage} from '@/core/utils/pagination.utils.js';

import {mapPlanSnapshot,page,own,uuid,type PlanSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.js';
import {buildPlanListWhereClause,computeCatalogSummary,type PlanListFilters,type PricingCatalogSummary,type SummaryPlanRow,type SummarySubscriberRow} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-summary.helpers.js';

import type {NumberedPage} from '@/core/types/pagination.types.js';

export interface CatalogQuery {query(sql:string,parameters?:unknown[]):Promise<unknown>;}
export interface CatalogResult {readonly items:readonly PlanSnapshot[];readonly nextAfterId:string|null;}
const columns='id::text AS id,name,currency,monthly_minor::text AS monthly_minor,yearly_minor::text AS yearly_minor,half_yearly_minor::text AS half_yearly_minor,branch_limit,member_limit,admin_limit,staff_limit,seat_limit,locker_limit,sms_credits,whatsapp_credits,storage_limit_bytes::text AS storage_limit_bytes,api_access,export_access,advanced_reports,free_trial,trial_days,backup_policy,support_level,tier_type,is_popular,active,revision';
const guard="deleted_at IS NULL AND current_database()=$1 AND current_setting('transaction_read_only',true)='on' AND current_setting('transaction_isolation',true)='repeatable read'";
/**
 * superadmin-plans-pricing-catalog-read.repository implementation.
 */
export class SuperadminPlansPricingCatalogReadRepository {
 constructor(private readonly masterDatabase:string){if(!/^[a-z][a-z0-9_]{0,62}$/.test(masterDatabase))throw new InternalServerErrorException('PLANS.DATABASE.CONFIG_INVALID');}
 private async verify(q:CatalogQuery):Promise<void>{const rows=await q.query("SELECT current_database() AS database_name,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation");if(!Array.isArray(rows)||rows.length!==1||own(rows[0],'database_name')!==this.masterDatabase||own(rows[0],'read_only')!=='on'||own(rows[0],'isolation')!=='repeatable read')throw new InternalServerErrorException('PLANS.DATABASE.IDENTITY_MISMATCH');}
 async list(q:CatalogQuery,input:unknown):Promise<CatalogResult>{const f=page(input);await this.verify(q);const rows=await q.query(`SELECT ${columns} FROM public.superadmin_saas_plans WHERE ${guard} AND ($2::uuid IS NULL OR id>$2::uuid) ORDER BY id ASC LIMIT $3`,[this.masterDatabase,f.afterId,f.limit+1]);if(!Array.isArray(rows)||rows.length>f.limit+1)throw new InternalServerErrorException('PLANS.ROWS.INVALID');const result:PlanSnapshot[]=[];let prev=f.afterId;for(let i=0;i<rows.length;i++){const d=Object.getOwnPropertyDescriptor(rows,String(i));if(!d||!('value'in d))throw new InternalServerErrorException('PLANS.ROWS.INVALID');const entry=mapPlanSnapshot(d.value);if(prev!==null&&entry.id<=prev)throw new InternalServerErrorException('PLANS.ROWS.INVALID');prev=entry.id;result.push(entry);}const more=result.length>f.limit;if(more)result.pop();return Object.freeze({items:Object.freeze(result),nextAfterId:more?result[result.length-1].id:null});}
 async listPage(q:CatalogQuery,input:unknown,filters?:PlanListFilters):Promise<NumberedPage<PlanSnapshot>>{
  const f=parseNumberedPage(input);await this.verify(q);
  const {whereSql,params}=buildPlanListWhereClause(guard,this.masterDatabase,filters);
  const count=await q.query(`SELECT count(*)::text AS total FROM public.superadmin_saas_plans WHERE ${whereSql}`,params);
  if(!Array.isArray(count)||count.length!==1)throw new InternalServerErrorException('PLANS.ROWS.INVALID');
  const raw=own(count[0],'total');if(typeof raw!=='string'||!/^(0|[1-9][0-9]*)$/.test(raw)||raw.length>16||BigInt(raw)>BigInt(Number.MAX_SAFE_INTEGER))throw new InternalServerErrorException('PLANS.ROWS.INVALID');
  const total=Number(raw),meta=buildPaginationMeta(total,f.page,f.limit);
  const pageParams=[...params,f.limit,f.offset];
  const rows=await q.query(`SELECT ${columns} FROM public.superadmin_saas_plans WHERE ${whereSql} ORDER BY id ASC LIMIT $${pageParams.length-1} OFFSET $${pageParams.length}`,pageParams);
  if(!Array.isArray(rows)||rows.length!==Math.min(f.limit,Math.max(0,total-f.offset)))throw new InternalServerErrorException('PLANS.ROWS.INVALID');
  const items:PlanSnapshot[]=[];let previous='';for(const row of rows){const item=mapPlanSnapshot(row);if(item.id<=previous)throw new InternalServerErrorException('PLANS.ROWS.INVALID');previous=item.id;items.push(item);}
  return Object.freeze({items:Object.freeze(items),meta});
 }
 async getSummary(q:CatalogQuery):Promise<PricingCatalogSummary>{
  await this.verify(q);
  const [planRows,subscriberRows]=await Promise.all([
   q.query(`SELECT id::text AS id,name,active,is_popular,monthly_minor::text AS monthly_minor,half_yearly_minor::text AS half_yearly_minor,yearly_minor::text AS yearly_minor,member_limit,tier_type FROM public.superadmin_saas_plans WHERE ${guard} ORDER BY updated_at DESC, id ASC`,[this.masterDatabase]),
   q.query(`SELECT plan_id::text AS plan_id,COUNT(*)::int AS cnt FROM public.superadmin_saas_subscriptions WHERE deleted_at IS NULL AND status IN ('TRIAL','ACTIVE','PAST_DUE','GRACE_PERIOD') GROUP BY plan_id`),
  ]);
  return computeCatalogSummary(Array.isArray(planRows)?(planRows as SummaryPlanRow[]):[],Array.isArray(subscriberRows)?(subscriberRows as SummarySubscriberRow[]):[]);
 }
 async find(q:CatalogQuery,id:unknown):Promise<PlanSnapshot|null>{if(!uuid(id))throw new InternalServerErrorException('PLANS.ID.INVALID');await this.verify(q);const rows=await q.query(`SELECT ${columns} FROM public.superadmin_saas_plans WHERE ${guard} AND id=$2::uuid LIMIT 2`,[this.masterDatabase,id]);if(!Array.isArray(rows)||rows.length>1)throw new InternalServerErrorException('PLANS.ROWS.INVALID');if(!rows.length)return null;const d=Object.getOwnPropertyDescriptor(rows,'0');if(!d||!('value'in d))throw new InternalServerErrorException('PLANS.ROWS.INVALID');const entry=mapPlanSnapshot(d.value);if(entry.id!==id)throw new InternalServerErrorException('PLANS.ROWS.INVALID');return entry;}
}
