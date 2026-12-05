// RESPONSIBILITY: Read-only subscription/plan limit projection; no usage, quota grant or public API.
// FLOW: Verify MASTER_DB -> authorize tenant scope -> parameterized scoped read -> validate exact limits.
export interface PlanLimitQuerySource { query(sql:string, parameters?:unknown[]):Promise<unknown> }
export interface PlanLimitReadAuthorization { authorize(libraryId:string):Promise<{libraryId:string;actorId:string}|null> }
export const planLimitKeys=['BRANCH','ADMIN','STAFF','MEMBER','STORAGE','SMS','WHATSAPP'] as const;
export type PlanLimitKey=typeof planLimitKeys[number];
export interface PlanLimitSnapshot {
  libraryId:string; subscriptionId:string; planId:string; libraryRevision:number;
  subscriptionRevision:number; planRevision:number; observedAt:Date;
  limits:Readonly<Record<PlanLimitKey,string|null>>;
}
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const revision=(v:unknown):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=2147483647;
const quantity=(v:unknown,max:bigint):string|null=>{
  if(v===null)return null;
  if(typeof v!=='string'||!/^(0|[1-9][0-9]{0,18})$/.test(v)||BigInt(v)>max)throw Error('PLAN_LIMIT_INVALID');
  return v;
};
const columns={BRANCH:'branch_limit',ADMIN:'admin_limit',STAFF:'staff_limit',MEMBER:'member_limit',STORAGE:'storage_limit_bytes',SMS:'sms_credits',WHATSAPP:'whatsapp_credits'} as const;
const query=`SELECT l.id::text AS library_id, l.revision AS library_revision,
 s.id::text AS subscription_id, s.revision AS subscription_revision,
 p.id::text AS plan_id, p.revision AS plan_revision, statement_timestamp() AS observed_at,
 p.branch_limit::text, p.admin_limit::text, p.staff_limit::text, p.member_limit::text,
 p.storage_limit_bytes::text, p.sms_credits::text, p.whatsapp_credits::text
 FROM public.libraries l
 JOIN public.superadmin_saas_subscriptions s ON s.library_id=l.id
 JOIN public.superadmin_saas_plans p ON p.id=s.plan_id
 WHERE l.id=$1::uuid AND current_database()=$2
 AND l.deleted_at IS NULL AND l.status IN ('ACTIVE','TRIAL')
 AND s.deleted_at IS NULL AND s.status IN ('ACTIVE','TRIAL')
 AND s.starts_at<=statement_timestamp() AND (s.expires_at IS NULL OR s.expires_at>statement_timestamp())
 AND p.deleted_at IS NULL AND p.active IS TRUE LIMIT 2`;
export class SuperadminUsageOverviewPlanLimitReadRepository {
  private constructor(private readonly source:PlanLimitQuerySource,private readonly masterDatabase:string,private readonly auth:PlanLimitReadAuthorization){}
  static async bind(source:PlanLimitQuerySource,masterDatabase:string,auth:PlanLimitReadAuthorization):Promise<SuperadminUsageOverviewPlanLimitReadRepository>{
    if(!/^[a-z][a-z0-9_]{0,62}$/.test(masterDatabase))throw Error('MASTER_DATABASE_INVALID');
    const rows=await source.query('SELECT current_database() AS name');
    if(!Array.isArray(rows)||rows.length!==1||rows[0]?.name!==masterDatabase)throw Error('MASTER_DATABASE_MISMATCH');
    return new SuperadminUsageOverviewPlanLimitReadRepository(source,masterDatabase,auth);
  }
  async read(libraryId:string):Promise<PlanLimitSnapshot|null>{
    if(!uuid(libraryId))throw Error('PLAN_LIMIT_SCOPE_INVALID');
    const scope=await this.auth.authorize(libraryId);
    if(!scope||scope.libraryId!==libraryId||!uuid(scope.actorId))throw Error('PLAN_LIMIT_FORBIDDEN');
    const rows=await this.source.query(query,[libraryId,this.masterDatabase]);
    if(!Array.isArray(rows)||rows.length>1)throw Error('PLAN_LIMIT_AMBIGUOUS');
    if(rows.length===0)return null;
    const r=rows[0];
    if(!r||r.library_id!==libraryId||!uuid(r.subscription_id)||!uuid(r.plan_id)||!revision(r.library_revision)||!revision(r.subscription_revision)||!revision(r.plan_revision)||!(r.observed_at instanceof Date)||!Number.isFinite(r.observed_at.getTime()))throw Error('PLAN_LIMIT_ROW_INVALID');
    const limits=Object.freeze(Object.fromEntries(planLimitKeys.map(k=>[k,quantity(r[columns[k]],k==='STORAGE'?9223372036854775807n:2147483647n)]))) as Readonly<Record<PlanLimitKey,string|null>>;
    return {libraryId,subscriptionId:r.subscription_id,planId:r.plan_id,libraryRevision:r.library_revision,subscriptionRevision:r.subscription_revision,planRevision:r.plan_revision,observedAt:new Date(r.observed_at.getTime()),limits};
  }
}
