// RESPONSIBILITY: Read-only library directory projection over canonical master library, subscription, plan, branch, and member records.
// FLOW: superadmin-libraries-overview-runtime.factory.ts -> SuperadminLibrariesOverviewEnrichedDirectoryRepository -> PostgreSQL

import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';

import type {LibraryTx} from '@/core/tenant-registry/repositories/core-library-draft.repository.js';

const statuses=['DRAFT','ACTIVE','TRIAL','MAINTENANCE','SUSPENDED'] as const;
const tiers=['STARTER','PROFESSIONAL','ENTERPRISE','CUSTOM'] as const;
const current=['TRIAL','ACTIVE','PAST_DUE','GRACE_PERIOD','SUSPENDED'] as const;
type Status=typeof statuses[number];type Tier=typeof tiers[number];type Current=typeof current[number];
export interface DirectoryFilter {readonly search:string;readonly status:Status|null;readonly planTier:Tier|null;readonly includeOwner:boolean}
export interface DirectoryItem {
  readonly id:string;readonly code:string;readonly name:string;readonly city:string;readonly status:Status;readonly revision:number;
  readonly location:string;readonly joinedAt:string;readonly nextRenewal:string|null;
  readonly owner:string|null;readonly email:string|null;readonly phone:string|null;readonly gstNumber:string|null;
  readonly branches:number;readonly students:number;readonly revenue:number;
  readonly plan:Readonly<{id:string;name:string;tier:Tier|null;subscriptionStatus:Current;retired:boolean}>|null;
}
export interface DirectoryPage {readonly page:number;readonly limit:number;readonly total:number;readonly items:readonly DirectoryItem[]}
const invalid='LIBRARY.DIRECTORY.INVALID',evidence='LIBRARY.DIRECTORY.EVIDENCE_INVALID';
function own(v:unknown,k:string,fallback:unknown):unknown{const d=v&&typeof v==='object'?Object.getOwnPropertyDescriptor(v,k):undefined;if(!d)return fallback;invariant('value'in d,invalid);return d.value;}
export function snapshotDirectoryFilter(input:unknown):Readonly<DirectoryFilter>{
 invariant(input&&typeof input==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(input))&&Reflect.ownKeys(input).every(k=>['search','status','planTier','includeOwner'].includes(String(k))&&typeof k==='string'),invalid);
 const search=own(input,'search',''),status=own(input,'status',null),planTier=own(input,'planTier',null),includeOwner=own(input,'includeOwner',false);
 invariant(typeof search==='string'&&search.length<=30&&!/[\u0000-\u001f\u007f\uD800-\uDFFF]/u.test(search)&&(status===null||statuses.some(x=>x===status))&&(planTier===null||tiers.some(x=>x===planTier))&&typeof includeOwner==='boolean',invalid);
 invariant(!includeOwner||search.trim().length>0,invalid);
 return Object.freeze({search:search.trim(),status:status as Status|null,planTier:planTier as Tier|null,includeOwner});
}
function active(tx:LibraryTx):void{invariant(tx.queryRunner?.isTransactionActive===true,'LIBRARY.TRANSACTION.REQUIRED');}
function nonNegNum(v:unknown):number{if(v===null||v===undefined||v==='')return 0;const n=Number(v);invariant(Number.isFinite(n)&&n>=0,evidence);return n;}
function optStr(v:unknown):string|null{if(v===null||v===undefined)return null;invariant(typeof v==='string',evidence);const s=v.trim();return s.length>0?s:null;}
function map(r:Record<string,unknown>):Readonly<DirectoryItem>{
 invariant(r&&uuid(r.id)&&typeof r.code==='string'&&r.code.length>0&&typeof r.name==='string'&&r.name.length>0&&typeof r.city==='string'&&r.city.length>0&&statuses.some(s=>s===r.status)&&typeof r.revision==='number'&&Number.isInteger(r.revision)&&r.revision>=0&&r.revision<=2147483647,evidence);
 let plan:DirectoryItem['plan']=null;
 if(r.subscription_id===null){invariant(r.plan_id===null&&r.plan_name===null&&r.plan_tier===null&&r.subscription_status===null&&r.plan_retired===null,evidence);}
 else{invariant(uuid(r.subscription_id)&&uuid(r.plan_id)&&typeof r.plan_name==='string'&&r.plan_name.trim().length>0&&r.plan_name.length<=200&&(r.plan_tier===null||tiers.some(x=>x===r.plan_tier))&&current.some(x=>x===r.subscription_status)&&typeof r.plan_retired==='boolean',evidence);plan=Object.freeze({id:r.plan_id,name:r.plan_name,tier:r.plan_tier as Tier|null,subscriptionStatus:r.subscription_status as Current,retired:r.plan_retired});}
 const joinedAt=r.joined_at;
 invariant(typeof joinedAt==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(joinedAt),evidence);
 invariant(r.state===null||typeof r.state==='string',evidence);
 const location=[r.city,r.state].filter(Boolean).join(', ');
 const nextRenewal=r.next_renewal;
 invariant(nextRenewal===null||typeof nextRenewal==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(nextRenewal)&&plan!==null,evidence);
 return Object.freeze({
   location,joinedAt,nextRenewal,id:r.id,code:r.code,name:r.name,city:r.city,status:r.status as Status,revision:r.revision,plan,
   owner:optStr(r.owner_name),email:optStr(r.contact_email),phone:optStr(r.contact_phone),gstNumber:optStr(r.tax_registration_number),
   branches:Math.trunc(nonNegNum(r.branch_count)),students:Math.trunc(nonNegNum(r.student_count)),revenue:nonNegNum(r.monthly_revenue_inr),
 });
}
const scope=" FROM public.libraries l LEFT JOIN LATERAL (SELECT s1.id,s1.plan_id,s1.status,s1.billing_cycle,s1.renewal_date,s1.recurring_amount_minor FROM public.superadmin_saas_subscriptions s1 WHERE s1.library_id=l.id AND s1.deleted_at IS NULL AND s1.status IN ('TRIAL','ACTIVE','PAST_DUE','GRACE_PERIOD','SUSPENDED') ORDER BY CASE s1.status WHEN 'ACTIVE' THEN 0 WHEN 'TRIAL' THEN 1 WHEN 'PAST_DUE' THEN 2 WHEN 'GRACE_PERIOD' THEN 3 ELSE 4 END ASC, s1.created_at DESC, s1.id DESC LIMIT 1) s ON TRUE LEFT JOIN public.superadmin_saas_plans p ON p.id=s.plan_id WHERE l.deleted_at IS NULL AND current_database()=$1 AND ($2::text IS NULL OR l.status=$2) AND ($3::text IS NULL OR p.tier_type=$3) AND ($4::text='' OR strpos(lower(l.name),lower($4))>0 OR strpos(lower(concat_ws(', ',l.city,l.state)),lower($4))>0 OR strpos(lower(l.code),lower($4))>0 OR ($5::boolean AND strpos(lower(l.owner_name),lower($4))>0))";
const selectCols="l.id::text AS id,l.code,l.name,l.city,l.state,l.owner_name,l.contact_email,l.contact_phone,l.tax_registration_number,to_char(l.created_at AT TIME ZONE 'UTC','YYYY-MM-DD') AS joined_at,l.status,l.revision,to_char(s.renewal_date,'YYYY-MM-DD') AS next_renewal,s.id::text AS subscription_id,p.id::text AS plan_id,p.name AS plan_name,p.tier_type AS plan_tier,s.status AS subscription_status,CASE WHEN p.id IS NULL THEN NULL ELSE p.deleted_at IS NOT NULL OR NOT p.active END AS plan_retired,(SELECT count(*)::int FROM public.branches b WHERE b.library_id=l.id AND b.deleted_at IS NULL) AS branch_count,(SELECT count(*)::int FROM public.admin_members m WHERE m.library_id=l.id AND m.deleted_at IS NULL) AS student_count,ROUND(CASE WHEN s.id IS NULL OR UPPER(s.status) IN ('CANCELLED','EXPIRED','DRAFT','TRIAL') THEN 0 WHEN s.billing_cycle='YEARLY' THEN COALESCE(s.recurring_amount_minor,0)::numeric/1200 WHEN s.billing_cycle='HALF_YEARLY' THEN COALESCE(s.recurring_amount_minor,0)::numeric/600 ELSE COALESCE(s.recurring_amount_minor,0)::numeric/100 END,2)::float8 AS monthly_revenue_inr";
/** Superadmin-authorized enriched directory query (never exposes internal database_identifier). */
export class SuperadminLibrariesOverviewEnrichedDirectoryRepository {
 constructor(private readonly db:string){invariant(databaseName(db),'LIBRARY.DATABASE.INVALID');}
 async list(tx:LibraryTx,page:number,limit:number,input:unknown):Promise<Readonly<DirectoryPage>>{
  const f=snapshotDirectoryFilter(input);invariant(Number.isInteger(page)&&page>=1&&page<=10000&&Number.isInteger(limit)&&limit>=1&&limit<=100,invalid);active(tx);
  const identity=await tx.query("SELECT current_database() AS name,current_setting('transaction_isolation',true) AS isolation");active(tx);invariant(Array.isArray(identity)&&identity.length===1&&identity[0]?.name===this.db&&identity[0]?.isolation==='repeatable read','LIBRARY.DATABASE.MISMATCH');
  const params=[this.db,f.status,f.planTier,f.search,f.includeOwner],offset=(page-1)*limit;
  const counts=await tx.query('SELECT count(*)::text AS total,count(DISTINCT l.id)::text AS distinct_total'+scope,params);active(tx);
  invariant(Array.isArray(counts)&&counts.length===1&&typeof counts[0]?.total==='string'&&/^(0|[1-9][0-9]{0,15})$/.test(counts[0].total)&&counts[0].total===counts[0].distinct_total,evidence);
  const total=Number(counts[0].total);invariant(Number.isSafeInteger(total),evidence);
  const rows=await tx.query('SELECT '+selectCols+scope+' ORDER BY l.created_at DESC,l.id DESC LIMIT $6 OFFSET $7',[...params,limit,offset]);active(tx);
  invariant(Array.isArray(rows)&&rows.length===Math.min(limit,Math.max(0,total-offset)),evidence);const items=rows.map(map);
  invariant(new Set(items.map(x=>x.id)).size===items.length&&items.every(x=>(f.status===null||x.status===f.status)&&(f.planTier===null||x.plan?.tier===f.planTier)),evidence);
  return Object.freeze({page,limit,total,items:Object.freeze(items)});
 }
}
