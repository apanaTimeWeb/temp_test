// RESPONSIBILITY: Shared tenant-scoped, same-connection read transaction using an existing routed pool.
// FLOW: Trusted context -> registry binding -> pool lease -> read-only transaction -> identity -> work -> recheck -> cleanup.
import {databaseName as dbName,uuid} from '@/core/database/database-policy.js';
export interface ReadQuery {query(sql:string,parameters?:unknown[]):Promise<unknown>}
export interface ReadRunner extends ReadQuery {
  readonly isTransactionActive:boolean; readonly isReleased:boolean;
  connect():Promise<unknown>; startTransaction(isolation:'REPEATABLE READ'):Promise<void>;
  commitTransaction():Promise<void>; rollbackTransaction():Promise<void>; release():Promise<void>;
}
export interface RoutedReadSource {readonly databaseIdentifier:string;createQueryRunner():ReadRunner;quarantine():void;close():Promise<void>}
export interface ReadRouter {withTenant<T>(work:(source:RoutedReadSource)=>Promise<T>):Promise<T>}
export interface ReadScope {readonly subject:string;readonly libraryId:string;readonly branchId?:string;readonly expiresAtMs:number;readonly databaseIdentifier:string;readonly registryRevision:number}
export interface ReadContext {current():Readonly<ReadScope>}
export interface ActiveReadTenant {readonly libraryId:string;readonly databaseIdentifier:string;readonly status:string;readonly revision:number;readonly schemaVersion:string|null;readonly attemptId:string;readonly verifiedAt:string|null}
export interface ReadRegistry {active(libraryId:string):Promise<Readonly<ActiveReadTenant>>}
const identitySql="SELECT current_database() AS db,current_setting('library.tenant_database',true) AS tenant_db,current_setting('library.master_database',true) AS master_db,current_setting('library.tenant_id',true) AS library_id,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation";
function field(v:unknown,k:string):unknown {const d=v&&typeof v==='object'?Object.getOwnPropertyDescriptor(v,k):undefined;return d&&'value'in d?d.value:undefined;}
function sameTenant(a:Readonly<ActiveReadTenant>,b:Readonly<ActiveReadTenant>):boolean {return a.libraryId===b.libraryId&&a.databaseIdentifier===b.databaseIdentifier&&a.status===b.status&&a.revision===b.revision&&a.schemaVersion===b.schemaVersion&&a.attemptId===b.attemptId&&a.verifiedAt===b.verifiedAt;}
export class TenantReadTransactionLease {
  constructor(private readonly context:ReadContext,private readonly registry:ReadRegistry,private readonly router:ReadRouter,private readonly masterDatabase:string){if(!dbName(masterDatabase))throw Error('DATABASE.READ.CONFIG_INVALID');}
  async withReadTransaction<T>(tenant:Readonly<ActiveReadTenant>,work:(query:ReadQuery)=>Promise<T>):Promise<T> {
    const expected=Object.freeze({...tenant}),scope=this.context.current();
    const assertScope=()=>{if(this.context.current()!==scope||scope.expiresAtMs<=Date.now()||!uuid(scope.subject)||!uuid(scope.libraryId)||scope.libraryId!==expected.libraryId||scope.databaseIdentifier!==expected.databaseIdentifier||scope.registryRevision!==expected.revision||expected.status!=='ACTIVE'||!dbName(expected.databaseIdentifier)||expected.databaseIdentifier===this.masterDatabase||!Number.isInteger(expected.revision)||expected.revision<0||expected.revision>2147483647||typeof expected.schemaVersion!=='string'||!expected.schemaVersion.trim()||!uuid(expected.attemptId)||typeof expected.verifiedAt!=='string'||!Number.isFinite(Date.parse(expected.verifiedAt)))throw Error('DATABASE.READ.SCOPE_MISMATCH');};
    const recheck=async()=>{assertScope();const fresh=await this.registry.active(expected.libraryId);assertScope();if(!sameTenant(expected,fresh))throw Error('DATABASE.READ.REGISTRY_CHANGED');};
    await recheck();
    const output=await this.router.withTenant(async source=>{
      await recheck();
      if(source.databaseIdentifier!==expected.databaseIdentifier)throw Error('DATABASE.READ.SOURCE_MISMATCH');
      const runner=source.createQueryRunner();
      let enabled=false,pending:Promise<unknown>|undefined,queryFailed=false,primaryError:unknown,failed=false;
      const assertRunner=()=>{if(runner.isReleased||!runner.isTransactionActive)throw Error('DATABASE.READ.TRANSACTION_REQUIRED');};
      try {
        await runner.connect();await runner.startTransaction('REPEATABLE READ');assertRunner();
        await runner.query('SET TRANSACTION READ ONLY');
        const rows=await runner.query(identitySql);
        const row=Array.isArray(rows)&&rows.length===1?rows[0]:null;
        if(field(row,'db')!==expected.databaseIdentifier||field(row,'tenant_db')!==expected.databaseIdentifier||field(row,'master_db')!==this.masterDatabase||field(row,'library_id')!==expected.libraryId||field(row,'read_only')!=='on'||field(row,'isolation')!=='repeatable read')throw Error('DATABASE.READ.IDENTITY_MISMATCH');
        await recheck();enabled=true;
        const query:ReadQuery=Object.freeze({query:async(sql:string,parameters?:unknown[])=>{
          if(!enabled||pending||queryFailed)throw Error('DATABASE.READ.QUERY_DENIED');
          assertScope();assertRunner();
          // Trusted owner-local SELECT statements only; do not allow transaction control through this port.
          // Database read-only enforcement is still required; this is not an arbitrary SQL sandbox.
          if(typeof sql!=='string'||!/^\s*SELECT\b/i.test(sql)||sql.includes(';'))throw Error('DATABASE.READ.QUERY_DENIED');
          const task=Promise.resolve().then(()=>runner.query(sql,parameters));pending=task;
          try{return await task;}catch(e){queryFailed=true;throw e;}finally{if(pending===task)pending=undefined;}
        }});
        const result=await work(query);enabled=false;
        if(pending||queryFailed)throw Error('DATABASE.READ.INCOMPLETE_QUERY');
        assertRunner();await recheck();await runner.commitTransaction();
        await recheck();return result;
      }catch(e){primaryError=e;failed=true;throw e;}
      finally {
        enabled=false;const cleanup:unknown[]=[];
        // Drain any started query before rollback or releasing the physical connection.
        if(pending)try{await pending;}catch(e){cleanup.push(e);}
        try{if(runner.isTransactionActive&&!runner.isReleased)await runner.rollbackTransaction();}catch(e){cleanup.push(e);source.quarantine();}
        try{if(!runner.isReleased)await runner.release();}catch(e){cleanup.push(e);source.quarantine();}
        if(cleanup.length)throw new AggregateError(failed?[primaryError,...cleanup]:cleanup,'DATABASE.READ.CLEANUP_FAILED');
      }
    });
    await recheck();return output;
  }
}
/** Adapter for an initialized, host-owned TypeORM PostgreSQL DataSource. No new pool or unverified factory is created. */
export interface InitializedReadDataSource {readonly isInitialized:boolean;readonly options:{readonly type:string;readonly database?:unknown};createQueryRunner():ReadRunner;destroy():Promise<void>}
export class ManagedTenantReadDataSource implements RoutedReadSource {
  private unhealthy=false;
  get isQuarantined():boolean {return this.unhealthy;}
  constructor(private readonly source:InitializedReadDataSource,readonly databaseIdentifier:string){if(!source.isInitialized||source.options.type!=='postgres'||!dbName(databaseIdentifier)||source.options.database!==databaseIdentifier)throw Error('DATABASE.READ.SOURCE_MISMATCH');}
  createQueryRunner():ReadRunner {if(this.unhealthy||!this.source.isInitialized||this.source.options.database!==this.databaseIdentifier)throw Error('DATABASE.READ.SOURCE_MISMATCH');return this.source.createQueryRunner();}
  quarantine():void{this.unhealthy=true;}
  async close():Promise<void>{this.quarantine();if(this.source.isInitialized)await this.source.destroy();}
}
