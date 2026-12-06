// RESPONSIBILITY: Bounded MASTER_DB schema/permission and Redis readiness evidence; never run DDL.
import {databaseName} from '../../database/database-policy.ts';
export interface HostProbeSource {readonly isInitialized:boolean;query(sql:string,params?:unknown[]):Promise<unknown>}
export interface HostProbeRedis {readonly status:string;ping():Promise<unknown>}
const tables=Object.freeze(['users','user_sessions','roles','permissions','role_user_assignments','permission_role_assignments','idempotency_keys','audit_logs','events_log','outbox_events','superadmin_saas_plans','superadmin_saas_promotions','superadmin_saas_subscriptions']);
export interface HostReadinessResult {readonly ready:boolean;readonly database:boolean;readonly redis:boolean;readonly schema:boolean;readonly permissions:boolean}
export class CoreHostReadinessService {
 private draining=false;private inFlight:Promise<HostReadinessResult>|null=null;
 beginDrain():void{this.draining=true;}
 private readonly permissionKeys:readonly string[];
 constructor(private readonly source:HostProbeSource,private readonly redis:HostProbeRedis,private readonly masterDatabase:string,permissionKeys:readonly string[]){
  if(!databaseName(masterDatabase)||!Array.isArray(permissionKeys)||permissionKeys.length<1||permissionKeys.length>4096||new Set(permissionKeys).size!==permissionKeys.length||!permissionKeys.every(x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(x)))throw Error('HOST.READINESS.CONFIG_INVALID');this.permissionKeys=Object.freeze([...permissionKeys]);
 }
 check():Promise<HostReadinessResult>{
  if(this.draining)return Promise.resolve(Object.freeze({ready:false,database:false,redis:false,schema:false,permissions:false}));
  if(this.inFlight===null)this.inFlight=this.probe().finally(()=>{this.inFlight=null;});return this.inFlight;
 }
 private async probe():Promise<HostReadinessResult>{
  let database=false,schema=false,permissions=false,redis=false;
  const db=async()=>{try{if(!this.source.isInitialized)return;const rows=await this.source.query('SELECT current_database() AS name');database=Array.isArray(rows)&&rows.length===1&&rows[0]?.name===this.masterDatabase;if(!database)return;
   const found=await this.source.query("SELECT name,to_regclass('public.'||quote_ident(name)) IS NOT NULL AS present FROM unnest($1::text[]) AS t(name)",[tables]);schema=Array.isArray(found)&&found.length===tables.length&&tables.every(name=>found.filter(x=>x?.name===name&&x?.present===true).length===1);if(!schema)return;
   const grants=await this.source.query('SELECT permission_key FROM public.permissions WHERE deleted_at IS NULL AND permission_key=ANY($1::text[])',[this.permissionKeys]);permissions=Array.isArray(grants)&&grants.length===this.permissionKeys.length&&this.permissionKeys.every(key=>grants.filter(x=>x?.permission_key===key).length===1);
  }catch{/* sanitized readiness evidence only */}};
  const cache=async()=>{try{redis=this.redis.status==='ready'&&await this.redis.ping()==='PONG';}catch{/* unavailable */}};
  await Promise.all([db(),cache()]);return Object.freeze({ready:!this.draining&&database&&schema&&permissions&&redis,database,schema,permissions,redis});
 }
}
