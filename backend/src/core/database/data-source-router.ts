// RESPONSIBILITY: Separate master and tenant connections; bound process-wide pools and lease lifetimes.
import {invariant,validatePolicy,type DatabasePolicy} from '@/core/database/database-policy.js';
import {TenantPoolBudget,type TenantPoolReservation} from '@/core/database/tenant-pool-budget.js';
import type {TenantContext} from '@/core/database/tenant-context.js';
import type {TenantRegistry} from '@/core/database/tenant-registry.js';
export interface ManagedDataSource {readonly databaseIdentifier:string; readonly isQuarantined?:boolean; close():Promise<void>}
// New adapter port: verify connected database, apply exact installed driver options, disable synchronize.
export interface DataSourceFactory<S extends ManagedDataSource> {
  open(request:Readonly<{databaseIdentifier:string;kind:'MASTER_DB'|'TENANT_DB';poolSize:number;synchronize:false;acquireMs:number;idleMs:number;statementMs:number;transactionMs:number}>):Promise<S>;
}
interface Entry<S> {source:S;leases:number;idleSince:number;quarantined:boolean;owner?:string;reservation?:TenantPoolReservation}
export class DataSourceRouter<S extends ManagedDataSource> {
  private readonly policy:Readonly<DatabasePolicy>;
  readonly tenantPoolBudget:TenantPoolBudget;
  private readonly tenants=new Map<string,Entry<S>>();
  private master:Entry<S>|undefined;
  private tail:Promise<void>=Promise.resolve();
  private closing=false;
  constructor(policy:DatabasePolicy,private readonly factory:DataSourceFactory<S>,private readonly registry:TenantRegistry,private readonly context:TenantContext,private readonly clock:()=>number=Date.now,budget?:TenantPoolBudget) {this.policy=validatePolicy(policy);this.tenantPoolBudget=budget??new TenantPoolBudget(this.policy);this.tenantPoolBudget.assertCompatible(this.policy);}
  private async serial<T>(work:()=>Promise<T>):Promise<T> {
    const previous=this.tail;let release!:()=>void;
    this.tail=new Promise<void>(r=>{release=r;});
    await previous;try{return await work();}finally{release();}
  }
  private async open(id:string,kind:'MASTER_DB'|'TENANT_DB'):Promise<Entry<S>> {
    const p=this.policy;
    // If opening fails without a verified close, conservatively retain its reservation.
    const reservation=kind==='TENANT_DB'?this.tenantPoolBudget.reserve(id,'ROUTED'):undefined;
    const source=await this.factory.open(Object.freeze({databaseIdentifier:id,kind,poolSize:kind==='MASTER_DB'?p.masterPool:p.tenantPool,synchronize:false,acquireMs:p.acquireMs,idleMs:p.idleMs,statementMs:p.statementMs,transactionMs:p.transactionMs}));
    return {source,leases:0,idleSince:this.clock(),quarantined:source.databaseIdentifier!==id,reservation};
  }
  private async closeEntry(e:Entry<S>):Promise<void>{await e.source.close();e.reservation?.releaseAfterClose();}
  private unhealthy(e:Entry<S>):boolean {return e.quarantined||e.source.isQuarantined===true;}
  private async evict():Promise<void> {
    for(const [id,e] of this.tenants) if(e.leases===0&&(this.unhealthy(e)||this.clock()-e.idleSince>=this.policy.idleMs)) {
      e.quarantined=true;await this.closeEntry(e);this.tenants.delete(id);
    }
  }
  private async evictLeastRecentlyUsed():Promise<void> {
    const candidate=[...this.tenants.entries()].filter(([,e])=>e.leases===0).sort((a,b)=>a[1].idleSince-b[1].idleSince)[0];
    if(!candidate)return;
    const [id,e]=candidate;e.quarantined=true;await this.closeEntry(e);this.tenants.delete(id);
  }
  private async lease<T>(e:Entry<S>,work:(s:S)=>Promise<T>):Promise<T> {
    try {invariant(!this.unhealthy(e),'DATABASE.SOURCE.IDENTITY_MISMATCH');const result=await work(e.source);invariant(!this.unhealthy(e),'DATABASE.SOURCE.IDENTITY_MISMATCH');return result;}
    finally {await this.serial(async()=>{e.leases--;e.idleSince=this.clock();});}
  }
  // Master access is for trusted core consumers only, not a request-level authorization bypass.
  async withMaster<T>(work:(s:S)=>Promise<T>):Promise<T> {
    const e=await this.serial(async()=>{invariant(!this.closing,'DATABASE.ROUTER.CLOSING');
      if(this.master&&this.unhealthy(this.master)&&this.master.leases===0){this.master.quarantined=true;await this.master.source.close();this.master=undefined;}
      if(!this.master)this.master=await this.open(this.policy.masterDatabase,'MASTER_DB');
      invariant(!this.unhealthy(this.master),'DATABASE.SOURCE.IDENTITY_MISMATCH');this.master.leases++;return this.master;});
    return this.lease(e,work);
  }
  async withTenant<T>(work:(s:S)=>Promise<T>):Promise<T> {
    const c=this.context.current();
    invariant(!this.closing,'DATABASE.ROUTER.CLOSING');
    // Registry I/O may itself lease the master pool. Never await it under the pool mutex.
    const r=await this.registry.active(c.libraryId);
    invariant(c.expiresAtMs>Date.now()&&r.databaseIdentifier===c.databaseIdentifier&&r.revision===c.registryRevision,'TENANT.REGISTRY.CONTEXT_STALE');
    const e=await this.serial(async()=>{
      invariant(!this.closing,'DATABASE.ROUTER.CLOSING');await this.evict();
      invariant(this.context.current()===c,'AUTH.TENANT.CONTEXT_REQUIRED');
      let entry=this.tenants.get(r.databaseIdentifier);
      if(!entry){
        if(this.tenantPoolBudget.available<=0)await this.evictLeastRecentlyUsed();
        invariant(this.tenantPoolBudget.available>0,'DATABASE.POOL.CAPACITY');
        entry=await this.open(r.databaseIdentifier,'TENANT_DB');entry.owner=c.libraryId;this.tenants.set(r.databaseIdentifier,entry);
      }
      invariant(entry.owner===c.libraryId,'TENANT.REGISTRY.DATABASE_COLLISION');
      invariant(!this.unhealthy(entry),'DATABASE.SOURCE.IDENTITY_MISMATCH');
      invariant(this.context.current()===c,'AUTH.TENANT.CONTEXT_REQUIRED');entry.leases++;return entry;
    });
    return this.lease(e,async source=>{
      // Opening a connection can take time. Recheck after all acquisition awaits.
      invariant(this.context.current()===c,'AUTH.TENANT.CONTEXT_REQUIRED');
      const fresh=await this.registry.active(c.libraryId);
      invariant(fresh.databaseIdentifier===c.databaseIdentifier&&fresh.revision===c.registryRevision,'TENANT.REGISTRY.CONTEXT_STALE');
      invariant(this.context.current()===c,'AUTH.TENANT.CONTEXT_REQUIRED');
      invariant(source.databaseIdentifier===c.databaseIdentifier&&!this.unhealthy(e),'DATABASE.SOURCE.IDENTITY_MISMATCH');
      return work(source);
    });
  }
  async sweepIdle():Promise<void>{await this.serial(()=>this.evict());}
  async shutdown():Promise<void>{await this.serial(async()=>{
    this.closing=true;invariant(!this.master?.leases&&[...this.tenants.values()].every(e=>!e.leases),'DATABASE.POOL.LEASES_ACTIVE');
    for(const [id,e] of this.tenants){e.quarantined=true;await this.closeEntry(e);this.tenants.delete(id);}
    if(this.master){this.master.quarantined=true;await this.master.source.close();this.master=undefined;}
  });}
}
