// RESPONSIBILITY: Count cached and provisioning tenant pools against one explicit process allocation.
// Host must allocate cluster capacity across processes and bind the same ledger to every local pool owner.
import {DatabaseBoundaryError,databaseName,invariant,validatePolicy,type DatabasePolicy} from '@/core/database/database-policy.js';
export class TenantPoolContentionError extends DatabaseBoundaryError {
 constructor(code:'DATABASE.POOL.CAPACITY'|'DATABASE.POOL.RESERVATION_EXISTS'){super(code);this.name='TenantPoolContentionError';}
}
export type TenantPoolKind='ROUTED'|'PROVISIONING';
export interface TenantPoolReservation {readonly databaseIdentifier:string;readonly kind:TenantPoolKind;releaseAfterClose():void}
export class TenantPoolBudget {
 private readonly policy:Readonly<DatabasePolicy>;
 private readonly reservations=new Map<string,object>();
 constructor(input:DatabasePolicy){this.policy=validatePolicy(input);}
 assertCompatible(input:DatabasePolicy):void{
  const p=validatePolicy(input),q=this.policy;
  invariant(p.masterDatabase===q.masterDatabase&&p.totalConnections===q.totalConnections&&p.masterPool===q.masterPool&&p.tenantPool===q.tenantPool&&p.maxTenantPools===q.maxTenantPools,'DATABASE.POOL.BUDGET_MISMATCH');
 }
 get available():number{return this.policy.maxTenantPools-this.reservations.size;}
 reserve(databaseIdentifier:string,kind:TenantPoolKind):TenantPoolReservation{
  invariant(databaseName(databaseIdentifier)&&databaseIdentifier!==this.policy.masterDatabase&&(kind==='ROUTED'||kind==='PROVISIONING'),'DATABASE.POOL.RESERVATION_INVALID');
  if(this.reservations.has(databaseIdentifier))throw new TenantPoolContentionError('DATABASE.POOL.RESERVATION_EXISTS');
  if(this.available<=0)throw new TenantPoolContentionError('DATABASE.POOL.CAPACITY');
  const token={};this.reservations.set(databaseIdentifier,token);
  return Object.freeze({databaseIdentifier,kind,releaseAfterClose:()=>{
   invariant(this.reservations.get(databaseIdentifier)===token,'DATABASE.POOL.RESERVATION_STALE');
   this.reservations.delete(databaseIdentifier);
  }});
 }
 snapshot():Readonly<{tenantPools:number;availableTenantPools:number;reservedConnections:number}>{
  return Object.freeze({tenantPools:this.reservations.size,availableTenantPools:this.available,reservedConnections:this.policy.masterPool+this.reservations.size*this.policy.tenantPool});
 }
}
export interface ProvisioningPoolSource {readonly isInitialized:boolean;initialize():Promise<unknown>;destroy():Promise<void>}
// Never release a slot after an ambiguous initialization or failed cleanup.
export async function withProvisioningPool<T,S extends ProvisioningPoolSource>(budget:TenantPoolBudget,databaseIdentifier:string,source:S,work:(source:S)=>Promise<T>):Promise<T>{
 const initialized=():boolean=>source.isInitialized;
 invariant(initialized()===false,'DATABASE.POOL.SOURCE_ALREADY_OPEN');
 const slot=budget.reserve(databaseIdentifier,'PROVISIONING');let failed=false;let failure:unknown;
 try{await source.initialize();invariant(initialized()===true,'DATABASE.POOL.INITIALIZATION_UNVERIFIED');return await work(source);}
 catch(error){failed=true;failure=error;throw error;}
 finally{
  try{invariant(initialized()===true,'DATABASE.POOL.CLEANUP_UNVERIFIED');await source.destroy();invariant(initialized()===false,'DATABASE.POOL.CLEANUP_UNVERIFIED');slot.releaseAfterClose();}
  catch(cleanup){if(failed)throw new AggregateError([failure,cleanup],'TENANT.PROVISIONING.CLEANUP_FAILED');throw cleanup;}
 }
}
