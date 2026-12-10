// RESPONSIBILITY: Conditional feature snapshot read; no writes, registration or public authorization.
// FLOW: services -> SuperadminFeaturesOverviewSnapshotReadRepository -> PostgreSQL (libraries, superadmin_saas_subscriptions, superadmin_saas_plans, feature_definitions, superadmin_platform_feature_defaults, superadmin_plan_feature_entitlements, superadmin_tenant_feature_overrides)

import { InternalServerErrorException } from '@nestjs/common';

import type {PlanFeatureSnapshot,PlanEntitlementRow} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-domain/superadmin-features-overview-plan-entitlement.domain.js';
import type {CandidateOverride} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-domain/superadmin-features-overview-candidate-policy.domain.js';

export interface SnapshotQuery {libraryId:string;featureKey:string;branchRefId?:string}
export interface SnapshotQuerySource {query(sql:string,parameters?:unknown[]):Promise<unknown>}
export interface SnapshotAuthority {
  authorize(query:Readonly<SnapshotQuery>):Promise<{actorId:string;libraryId:string;featureKey:string;branchRefId:string|null;branchVerified:boolean}|null>;
  verifyEvidence(scope:Readonly<SnapshotQuery>,evidence:Readonly<{kind:'ENTITLEMENT'|'OVERRIDE';id:string;actorId:string;revision:number;featureId:string;planId:string;branchRefId:string|null}>):Promise<boolean>;
}
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const rev=(v:unknown):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=2147483647;
const date=(v:unknown):v is Date=>v instanceof Date&&Number.isFinite(v.getTime());
const nullableDate=(v:unknown):v is Date|null=>v===null||date(v);
// Capture only selected SQL fields as own data properties before any evidence callback.
const baseKeys=['library_id','subscription_id','subscription_status','starts_at','subscription_expires','plan_id','plan_revision','tier_type','feature_id','feature_key','feature_revision','default_id','platform_default','starter_plan_allowed','professional_plan_allowed','enterprise_plan_allowed','entitlement_id','allowed','entitlement_plan_revision','entitlement_feature_revision','entitlement_revision','entitlement_actor','observed_at'] as const;
const overrideKeys=['override_id','override_library_id','override_feature_id','override_branch_id','override_status','override_expires','override_actor','override_revision'] as const;
function captureRow(raw:unknown) {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new InternalServerErrorException('FEATURE_SNAPSHOT_INVALID');
  return Object.fromEntries([...baseKeys,...overrideKeys].map(key=>{
    const descriptor=Object.getOwnPropertyDescriptor(raw,key);
    if(descriptor&&!('value' in descriptor))throw new InternalServerErrorException('FEATURE_SNAPSHOT_INVALID');
    const value=descriptor?.value;
    if(value instanceof Date){
      const time=Date.prototype.getTime.call(value);
      if(!Number.isFinite(time))throw new InternalServerErrorException('FEATURE_SNAPSHOT_INVALID');
      return [key,new Date(time)];
    }
    if(value!==null&&value!==undefined&&typeof value!=='string'&&typeof value!=='number'&&typeof value!=='boolean')throw new InternalServerErrorException('FEATURE_SNAPSHOT_INVALID');
    return [key,value];
  }));
}
const sql=`SELECT l.id::text AS library_id,s.id::text AS subscription_id,s.status AS subscription_status,
 s.starts_at,s.expires_at AS subscription_expires,p.id::text AS plan_id,p.revision AS plan_revision,p.tier_type,
 f.id::text AS feature_id,f.feature_key,f.revision AS feature_revision,d.id::text AS default_id,
 d.platform_default,d.starter_plan_allowed,d.professional_plan_allowed,d.enterprise_plan_allowed,
 e.id::text AS entitlement_id,e.allowed,e.plan_revision AS entitlement_plan_revision,
 e.feature_revision AS entitlement_feature_revision,e.revision AS entitlement_revision,e.updated_by_id::text AS entitlement_actor,
 o.id::text AS override_id,o.library_id::text AS override_library_id,o.feature_id::text AS override_feature_id,
 o.branch_ref_id::text AS override_branch_id,o.override_status,o.expires_at AS override_expires,
 o.updated_by_id::text AS override_actor,o.revision AS override_revision,statement_timestamp() AS observed_at
 FROM public.libraries l
 JOIN public.superadmin_saas_subscriptions s ON s.library_id=l.id
 JOIN public.superadmin_saas_plans p ON p.id=s.plan_id
 JOIN public.feature_definitions f ON f.feature_key=$2
 JOIN public.superadmin_platform_feature_defaults d ON d.feature_id=f.id
 JOIN public.superadmin_plan_feature_entitlements e ON e.plan_id=p.id AND e.feature_id=f.id
 LEFT JOIN public.superadmin_tenant_feature_overrides o ON o.library_id=l.id AND o.feature_id=f.id
  AND (o.branch_ref_id IS NULL OR o.branch_ref_id=$3::uuid) AND o.deleted_at IS NULL
  AND (o.expires_at IS NULL OR o.expires_at>statement_timestamp())
 WHERE l.id=$1::uuid AND current_database()=$4 AND l.deleted_at IS NULL AND l.status IN ('ACTIVE','TRIAL')
 AND s.deleted_at IS NULL AND s.status IN ('ACTIVE','TRIAL') AND s.starts_at<=statement_timestamp()
 AND (s.expires_at IS NULL OR s.expires_at>statement_timestamp()) AND p.deleted_at IS NULL AND p.active IS TRUE
 AND f.deleted_at IS NULL AND d.deleted_at IS NULL AND e.deleted_at IS NULL LIMIT 3`;
/**
 * superadmin-features-overview-snapshot-read.repository implementation.
 */
export class SuperadminFeaturesOverviewSnapshotReadRepository {
  private constructor(private readonly source:SnapshotQuerySource,private readonly database:string,private readonly authority:SnapshotAuthority){}
  static async bind(source:SnapshotQuerySource,database:string,authority:SnapshotAuthority):Promise<SuperadminFeaturesOverviewSnapshotReadRepository>{
    if(typeof database!=='string'||!/^[a-z][a-z0-9_]{0,62}$/.test(database))throw new InternalServerErrorException('MASTER_DATABASE_INVALID');
    const rows=await source.query('SELECT current_database() AS name');
    if(!Array.isArray(rows)||rows.length!==1||rows[0]?.name!==database)throw new InternalServerErrorException('MASTER_DATABASE_MISMATCH');
    return new SuperadminFeaturesOverviewSnapshotReadRepository(source,database,authority);
  }
  async read(query:Readonly<SnapshotQuery>):Promise<{featureKey:string;observedAt:Date;snapshot:PlanFeatureSnapshot}|null>{
    if(!query||typeof query!=='object')throw new InternalServerErrorException('FEATURE_SCOPE_INVALID');
    const scope=Object.freeze({libraryId:query.libraryId,featureKey:query.featureKey,branchRefId:query.branchRefId});
    if(!uuid(scope.libraryId)||typeof scope.featureKey!=='string'||!/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(scope.featureKey)||(scope.branchRefId!==undefined&&!uuid(scope.branchRefId)))throw new InternalServerErrorException('FEATURE_SCOPE_INVALID');
    const branch=scope.branchRefId??null,auth=await this.authority.authorize(scope);
    if(!auth||!uuid(auth.actorId)||auth.libraryId!==scope.libraryId||auth.featureKey!==scope.featureKey||auth.branchRefId!==branch||(branch!==null&&auth.branchVerified!==true))throw new InternalServerErrorException('FEATURE_SCOPE_FORBIDDEN');
    const rawRows=await this.source.query(sql,[scope.libraryId,scope.featureKey,branch,this.database]);
    if(!Array.isArray(rawRows)||rawRows.length>2)throw new InternalServerErrorException('FEATURE_SNAPSHOT_AMBIGUOUS');
    if(!rawRows.length)return null;
    const rows=Array.from(rawRows,captureRow);
    const r=rows[0];
    if(!r||r.library_id!==scope.libraryId||r.feature_key!==scope.featureKey||![r.subscription_id,r.plan_id,r.feature_id,r.default_id,r.entitlement_id,r.entitlement_actor].every(uuid)||
      ![r.plan_revision,r.feature_revision,r.entitlement_revision,r.entitlement_plan_revision,r.entitlement_feature_revision].every(rev)||
      r.entitlement_plan_revision!==r.plan_revision||r.entitlement_feature_revision!==r.feature_revision||!['ACTIVE','TRIAL'].includes(r.subscription_status)||
      !date(r.observed_at)||!date(r.starts_at)||!nullableDate(r.subscription_expires)||r.starts_at>r.observed_at||(r.subscription_expires!==null&&r.subscription_expires<=r.observed_at)||
      !['STARTER','PROFESSIONAL','ENTERPRISE','CUSTOM'].includes(r.tier_type)||![r.platform_default,r.starter_plan_allowed,r.professional_plan_allowed,r.enterprise_plan_allowed,r.allowed].every(v=>typeof v==='boolean'))throw new InternalServerErrorException('FEATURE_SNAPSHOT_INVALID');
    const keys=baseKeys;
    const overrides:CandidateOverride[]=[];const seen=new Set<string>();
    for(const item of rows){
      if(!item||keys.some(k=>r[k] instanceof Date?!date(item[k])||+item[k]!==+r[k]:item[k]!==r[k]))throw new InternalServerErrorException('FEATURE_SNAPSHOT_AMBIGUOUS');
      if(item.override_id===null){if(rows.length!==1)throw new InternalServerErrorException('FEATURE_SNAPSHOT_AMBIGUOUS');continue;}
      if(!uuid(item.override_id)||!uuid(item.override_actor)||!rev(item.override_revision)||item.override_library_id!==scope.libraryId||item.override_feature_id!==r.feature_id||
        (item.override_branch_id!==null&&(branch===null||item.override_branch_id!==branch))||!['Force_Enabled','Force_Disabled'].includes(item.override_status)||!nullableDate(item.override_expires)||(item.override_expires!==null&&item.override_expires<=r.observed_at))throw new InternalServerErrorException('FEATURE_OVERRIDE_INVALID');
      const key=item.override_branch_id??'tenant';if(seen.has(key))throw new InternalServerErrorException('FEATURE_SNAPSHOT_AMBIGUOUS');seen.add(key);
      if(await this.authority.verifyEvidence(scope,Object.freeze({kind:'OVERRIDE',id:item.override_id,actorId:item.override_actor,revision:item.override_revision,featureId:r.feature_id,planId:r.plan_id,branchRefId:item.override_branch_id}))!==true)throw new InternalServerErrorException('FEATURE_EVIDENCE_UNVERIFIED');
      overrides.push({libraryId:scope.libraryId,featureId:r.feature_id,branchRefId:item.override_branch_id,overrideStatus:item.override_status,expiresAt:item.override_expires,deletedAt:null});
    }
    if(await this.authority.verifyEvidence(scope,Object.freeze({kind:'ENTITLEMENT',id:r.entitlement_id,actorId:r.entitlement_actor,revision:r.entitlement_revision,featureId:r.feature_id,planId:r.plan_id,branchRefId:null}))!==true)throw new InternalServerErrorException('FEATURE_EVIDENCE_UNVERIFIED');
    const entitlement:PlanEntitlementRow={planId:r.plan_id,featureId:r.feature_id,planRevision:r.entitlement_plan_revision,featureRevision:r.entitlement_feature_revision,allowed:r.allowed,deletedAt:null};
    return {featureKey:scope.featureKey,observedAt:new Date(+r.observed_at),snapshot:{libraryId:scope.libraryId,featureId:r.feature_id,branchRefId:branch,tenantActive:true,branchVerified:branch!==null,featureActive:true,platformDefault:r.platform_default,tier:r.tier_type,starterPlanAllowed:r.starter_plan_allowed,professionalPlanAllowed:r.professional_plan_allowed,enterprisePlanAllowed:r.enterprise_plan_allowed,overrides,subscription:{libraryId:scope.libraryId,planId:r.plan_id,status:r.subscription_status,startsAt:r.starts_at,expiresAt:r.subscription_expires,deletedAt:null},plan:{id:r.plan_id,active:true,revision:r.plan_revision,deletedAt:null},featureRevision:r.feature_revision,explicitEntitlements:[entitlement]}};
  }
}
