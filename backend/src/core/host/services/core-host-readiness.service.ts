// RESPONSIBILITY: Bounded MASTER_DB schema/permission and Redis readiness evidence; never run DDL.
import {databaseName} from '@/core/database/database-policy.js';
export interface HostProbeSource {readonly isInitialized:boolean;query(sql:string,params?:unknown[]):Promise<unknown>}
export interface HostProbeRedis {readonly status:string;ping():Promise<unknown>;call?(command:string,...args:string[]):Promise<unknown>}
// Only columns exercised by the current Plans host; conditional schemas deliberately excluded.
const schemaColumns=Object.freeze({
 users:'id status deleted_at',user_sessions:'id user_id status revoked_at expires_at deleted_at',roles:'id scope deleted_at',permissions:'id permission_key deleted_at',
 role_user_assignments:'id user_id role_id expires_at library_id branch_ref_id deleted_at',permission_role_assignments:'role_id permission_id deleted_at',
 idempotency_keys:'id actor_id tenant_scope_key endpoint_key idempotency_key request_fingerprint status response_payload response_status updated_at',
 audit_logs:'id actor_id actor_role operation resource_type resource_id request_id library_id ip_address old_value new_value occurred_at outcome',
 events_log:'id event_id event_type aggregate_type aggregate_id occurred_at library_id schema_version payload',
 outbox_events:'id event_id event_type aggregate_id payload schema_version available_at published_at attempt_count status created_at updated_at',
 superadmin_saas_plans:'id name currency monthly_minor yearly_minor half_yearly_minor branch_limit member_limit admin_limit staff_limit sms_credits whatsapp_credits storage_limit_bytes api_access export_access advanced_reports free_trial trial_days backup_policy support_level tier_type is_popular active revision deleted_at updated_at',
 superadmin_saas_promotions:'id code description active discount_kind discount_amount_minor currency discount_percent expires_at max_uses applicable_plan_ids revision deleted_at updated_at',
 superadmin_saas_subscriptions:'id plan_id'
});
const requiredColumns=Object.freeze(Object.entries(schemaColumns).flatMap(([table,columns])=>columns.split(' ').map(column=>Object.freeze({table,column}))));
const columnProbeSql="SELECT required.table_name,required.column_name,(a.attnum IS NOT NULL) AS present FROM ROWS FROM (pg_catalog.unnest($1::text[]),pg_catalog.unnest($2::text[])) AS required(table_name,column_name) LEFT JOIN pg_catalog.pg_namespace n ON n.nspname='public' LEFT JOIN pg_catalog.pg_class c ON c.relnamespace=n.oid AND c.relname=required.table_name AND c.relkind IN ('r','p') LEFT JOIN pg_catalog.pg_attribute a ON a.attrelid=c.oid AND a.attname=required.column_name AND a.attnum>0 AND NOT a.attisdropped";
const libraryColumns = Object.entries({
 libraries:'id code name city revision status created_at deleted_at owner_name legal_business_name contact_email contact_phone address state postal_code country_code timezone tax_registration_number website_url updated_at',
 superadmin_saas_subscriptions:'library_id deleted_at status renewal_date'
}).flatMap(([table, columns]) => columns.split(' ').map(column => ({table, column})));
function hasRequiredColumns(rows:unknown, requiredColumns:readonly {table:string;column:string}[]):boolean {
 if(!Array.isArray(rows)||rows.length!==requiredColumns.length)return false;
 const expected=new Set(requiredColumns.map(x=>x.table+'.'+x.column));
 for(const row of rows){if(typeof row?.table_name!=='string'||typeof row?.column_name!=='string'||row.present!==true||!expected.delete(row.table_name+'.'+row.column_name))return false;}
 return expected.size===0;
}
export interface HostReadinessResult {readonly ready:boolean;readonly database:boolean;readonly redis:boolean;readonly schema:boolean;readonly permissions:boolean}
export class CoreHostReadinessService {
 private draining=false;private inFlight:Promise<HostReadinessResult>|null=null;
 beginDrain():void{this.draining=true;}
 private readonly columns: typeof requiredColumns;
 private readonly permissionKeys:readonly string[];
 constructor(private readonly source:HostProbeSource,private readonly redis:HostProbeRedis|null,private readonly masterDatabase:string,permissionKeys:readonly string[],librariesEnabled=false){
  this.columns=librariesEnabled?[...requiredColumns,...libraryColumns]:requiredColumns;
  if(!databaseName(masterDatabase)||!Array.isArray(permissionKeys)||permissionKeys.length<1||permissionKeys.length>4096||new Set(permissionKeys).size!==permissionKeys.length||!permissionKeys.every(x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(x)))throw Error('HOST.READINESS.CONFIG_INVALID');this.permissionKeys=Object.freeze([...permissionKeys]);
 }
 check():Promise<HostReadinessResult>{
  if(this.draining)return Promise.resolve(Object.freeze({ready:false,database:false,redis:false,schema:false,permissions:false}));
  if(this.inFlight===null)this.inFlight=this.probe().finally(()=>{this.inFlight=null;});return this.inFlight;
 }
 private async probe():Promise<HostReadinessResult>{
  let database=false,schema=false,permissions=false,redis=false;
  const db=async()=>{try{if(!this.source.isInitialized)return;const rows=await this.source.query('SELECT current_database() AS name');database=Array.isArray(rows)&&rows.length===1&&rows[0]?.name===this.masterDatabase;if(!database)return;
   const found=await this.source.query(columnProbeSql,[this.columns.map(x=>x.table),this.columns.map(x=>x.column)]);schema=hasRequiredColumns(found,this.columns);if(!schema)return;
   const grants=await this.source.query('SELECT permission_key FROM public.permissions WHERE deleted_at IS NULL AND permission_key=ANY($1::text[])',[this.permissionKeys]);permissions=Array.isArray(grants)&&grants.length===this.permissionKeys.length&&this.permissionKeys.every(key=>grants.filter(x=>x?.permission_key===key).length===1);
  }catch{/* sanitized readiness evidence only */}};
  const cache=async()=>{if(this.redis===null){redis=true;return;}try{if(this.redis.status!=='ready'||await this.redis.ping()!=='PONG')return;if(typeof this.redis.call==='function'){const len=await this.redis.call('XLEN','__library_os_readiness_streams_probe__');redis=typeof len==='number'&&Number.isInteger(len)&&len>=0;return;}redis=true;}catch{/* unavailable or Streams unsupported (e.g. Redis < 5.0) */}};
  await Promise.all([db(),cache()]);return Object.freeze({ready:!this.draining&&database&&schema&&permissions&&redis,database,schema,permissions,redis});
 }
}
