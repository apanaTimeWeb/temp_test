// RESPONSIBILITY: Execute only the reviewed tenant migration manifest and verify durable database evidence.
// FLOW: Trusted exclusive provisioning worker -> registry recheck -> owned, budgeted source -> manifest/history -> physical verification.
import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';
import type {TenantRecord} from '@/core/database/tenant-registry.js';
export interface MigrationSource {
 readonly isInitialized:boolean;readonly options:{readonly type:string;readonly database?:unknown};
 readonly migrations:readonly {readonly name?:string}[];
 query(sql:string,parameters?:unknown[]):Promise<unknown>;
 runMigrations(options:{transaction:'all'}):Promise<readonly {readonly name:string}[]>;
}
// Host must provide independent ownership evidence, a bounded pool reservation and exclusive provisioning lease.
// Never implement this port by blindly adopting a database with a matching name or session setting.
export interface OwnedMigrationAccess {withOwnedSource<T>(record:Readonly<TenantRecord>,work:(source:MigrationSource)=>Promise<T>):Promise<T>}
export interface MigrationRegistryReader {get(libraryId:string):Promise<Readonly<TenantRecord>>}
export interface PhysicalTableEvidence {readonly table:string;readonly constraints:readonly string[];readonly indexes:readonly string[];readonly triggers:readonly string[]}
export interface TenantMigrationManifest {readonly version:string;readonly migrations:readonly string[];readonly tables:readonly PhysicalTableEvidence[]}
const fail='TENANT.MIGRATION.EVIDENCE_INVALID';
const identifier=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z_][A-Za-z0-9_]{0,62}$/.test(x);
function field(row:unknown,k:string):unknown{const d=row&&typeof row==='object'?Object.getOwnPropertyDescriptor(row,k):undefined;invariant(d&&'value'in d,fail);return d.value;}
function rows(value:unknown):unknown[]{invariant(Array.isArray(value)&&Array.from({length:value.length},(_,i)=>Object.hasOwn(value,i)).every(Boolean),fail);return value;}
function one(value:unknown):unknown{const r=rows(value);invariant(r.length===1,fail);return r[0];}
function names(values:readonly string[]):readonly string[]{invariant(Array.isArray(values)&&values.every(identifier)&&new Set(values).size===values.length,fail);return Object.freeze([...values]);}
function manifest(m:TenantMigrationManifest):TenantMigrationManifest{
 invariant(typeof m.version==='string'&&m.version.length>0&&m.version.length<=100&&Array.isArray(m.migrations)&&m.migrations.length>0&&m.migrations.every(n=>typeof n==='string'&&/^[A-Za-z][A-Za-z0-9_]*[0-9]{13}$/.test(n))&&new Set(m.migrations).size===m.migrations.length&&Array.isArray(m.tables)&&m.tables.length>0,fail);
 const migrations=Object.freeze([...m.migrations]);for(let i=1;i<migrations.length;i++)invariant(migrations[i-1].slice(-13)<migrations[i].slice(-13),fail);
 const tables=Object.freeze(m.tables.map(t=>{invariant(identifier(t.table)&&t.constraints.length>0&&t.indexes.length>0,fail);return Object.freeze({table:t.table,constraints:names(t.constraints),indexes:names(t.indexes),triggers:names(t.triggers)});}));
 invariant(new Set(tables.map(t=>t.table)).size===tables.length,fail);return Object.freeze({version:m.version,migrations,tables});
}
function equal(a:readonly string[],b:readonly string[]):boolean{return a.length===b.length&&a.every((v,i)=>v===b[i]);}
function sameRecord(a:Readonly<TenantRecord>,b:Readonly<TenantRecord>):boolean{return a.libraryId===b.libraryId&&a.databaseIdentifier===b.databaseIdentifier&&a.attemptId===b.attemptId&&a.revision===b.revision&&a.status===b.status&&a.schemaVersion===b.schemaVersion&&a.verifiedAt===b.verifiedAt;}
export class TenantSchemaMigrationRunner {
 private readonly expected:TenantMigrationManifest;
 constructor(private readonly registry:MigrationRegistryReader,private readonly access:OwnedMigrationAccess,private readonly master:string,expected:TenantMigrationManifest){invariant(databaseName(master),fail);this.expected=manifest(expected);}
 private async fresh(record:Readonly<TenantRecord>):Promise<void>{invariant(sameRecord(record,await this.registry.get(record.libraryId)),'TENANT.MIGRATION.REGISTRY_CHANGED');}
 private async identity(source:MigrationSource,r:Readonly<TenantRecord>):Promise<void>{
  invariant(source.isInitialized&&source.options.type==='postgres'&&source.options.database===r.databaseIdentifier,fail);
  const evidence=one(await source.query("SELECT current_database() AS db,current_setting('library.tenant_database',true) AS tenant_db,current_setting('library.master_database',true) AS master_db,current_setting('library.tenant_id',true) AS library_id"));
  invariant(field(evidence,'db')===r.databaseIdentifier&&field(evidence,'tenant_db')===r.databaseIdentifier&&field(evidence,'master_db')===this.master&&field(evidence,'library_id')===r.libraryId,fail);
  invariant(Array.isArray(source.migrations)&&equal(source.migrations.map(m=>m.name??''),this.expected.migrations),fail);
 }
 private async history(source:MigrationSource):Promise<readonly string[]>{
  const present=field(one(await source.query("SELECT to_regclass('public.migrations') IS NOT NULL AS present")),'present');invariant(typeof present==='boolean',fail);
  const history=present?rows(await source.query('SELECT name,timestamp::text AS ts FROM public.migrations ORDER BY id ASC')):[];
  invariant(history.length<=this.expected.migrations.length,fail);
  for(let i=0;i<history.length;i++){const expected=this.expected.migrations[i];invariant(field(history[i],'name')===expected&&field(history[i],'ts')===expected.slice(-13),fail);}
  if(history.length===0){const count=field(one(await source.query("SELECT count(*)::text AS n FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S') AND NOT (c.relname='migrations' AND c.relkind='r') AND NOT (c.relname='migrations_id_seq' AND c.relkind='S')")),'n');invariant(count==='0','TENANT.MIGRATION.UNTRACKED_SCHEMA');}
  return Object.freeze(this.expected.migrations.slice(0,history.length));
 }
 private async physical(source:MigrationSource):Promise<void>{
  for(const t of this.expected.tables){
   const constraints=rows(await source.query("SELECT c.conname AS name FROM pg_catalog.pg_constraint c JOIN pg_catalog.pg_class r ON r.oid=c.conrelid JOIN pg_catalog.pg_namespace n ON n.oid=r.relnamespace WHERE n.nspname='public' AND r.relname=$1 AND r.relkind IN ('r','p') AND c.convalidated",[t.table]));
   const indexes=rows(await source.query("SELECT i.relname AS name FROM pg_catalog.pg_index x JOIN pg_catalog.pg_class r ON r.oid=x.indrelid JOIN pg_catalog.pg_class i ON i.oid=x.indexrelid JOIN pg_catalog.pg_namespace n ON n.oid=r.relnamespace WHERE n.nspname='public' AND r.relname=$1 AND x.indisvalid AND x.indisready",[t.table]));
   const triggers=rows(await source.query("SELECT t.tgname AS name FROM pg_catalog.pg_trigger t JOIN pg_catalog.pg_class r ON r.oid=t.tgrelid JOIN pg_catalog.pg_namespace n ON n.oid=r.relnamespace WHERE n.nspname='public' AND r.relname=$1 AND NOT t.tgisinternal AND t.tgenabled IN ('O','A')",[t.table]));
   for(const [expected,actual] of [[t.constraints,constraints],[t.indexes,indexes],[t.triggers,triggers]] as const){const set=new Set(actual.map(r=>field(r,'name')));invariant(expected.every(n=>set.has(n)),'TENANT.MIGRATION.PHYSICAL_SCHEMA_UNVERIFIED');}
  }
 }
 private async withSource<T>(input:Readonly<TenantRecord>,status:'MIGRATING'|'VERIFYING',version:string,work:(source:MigrationSource,record:Readonly<TenantRecord>)=>Promise<T>):Promise<T>{
  const r=Object.freeze({...input});invariant(uuid(r.libraryId)&&uuid(r.attemptId)&&databaseName(r.databaseIdentifier)&&r.databaseIdentifier!==this.master&&r.status===status&&Number.isInteger(r.revision)&&r.revision>=0&&r.revision<=2147483647&&version===this.expected.version,fail);
  await this.fresh(r);let entered=false;
  const result=await this.access.withOwnedSource(r,async source=>{invariant(!entered,fail);entered=true;await this.fresh(r);await this.identity(source,r);const output=await work(source,r);await this.identity(source,r);await this.fresh(r);return output;});
  invariant(entered,fail);await this.fresh(r);return result;
 }
 async migrateTenant(r:Readonly<TenantRecord>,targetVersion:string):Promise<void>{return this.withSource(r,'MIGRATING',targetVersion,async(source,record)=>{
  const before=await this.history(source);await this.fresh(record);
  if(before.length<this.expected.migrations.length){const applied=await source.runMigrations({transaction:'all'});invariant(Array.isArray(applied)&&equal(applied.map(m=>m.name),this.expected.migrations.slice(before.length)),fail);}
  invariant(equal(await this.history(source),this.expected.migrations),fail);await this.physical(source);
 });}
 async verifyTenant(r:Readonly<TenantRecord>,targetVersion:string):Promise<{schemaVersion:string;verifiedAt:string}>{return this.withSource(r,'VERIFYING',targetVersion,async source=>{
  invariant(equal(await this.history(source),this.expected.migrations),fail);await this.physical(source);
  const raw=field(one(await source.query('SELECT clock_timestamp() AS verified_at')),'verified_at');const date=raw instanceof Date?raw:typeof raw==='string'?new Date(raw):null;
  invariant(date&&Number.isFinite(date.valueOf()),fail);return Object.freeze({schemaVersion:this.expected.version,verifiedAt:date.toISOString()});
 });}
}
