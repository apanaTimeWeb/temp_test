// RESPONSIBILITY: Create request-local tenant scope only after verified JWT and server authorization.
import {AsyncLocalStorage} from 'node:async_hooks';
import {invariant,uuid} from '@/core/database/database-policy.js';
import {TenantRegistry} from '@/core/database/tenant-registry.js';
export interface VerifiedTenantClaims {subject:string;libraryId:string;branchId?:string;expiresAtMs:number}
// Trusted host integration port: implementation MUST verify signature, issuer, audience, expiry and revocation.
export interface TenantAuthPort {
  verifyJwt(token:string):Promise<VerifiedTenantClaims>;
  authorize(claims:Readonly<VerifiedTenantClaims>):Promise<boolean>;
}
export interface TenantScope extends VerifiedTenantClaims {databaseIdentifier:string;registryRevision:number}
export class TenantContext {
  private readonly storage=new AsyncLocalStorage<{scope:Readonly<TenantScope>;active:boolean}>();
  constructor(private readonly auth:TenantAuthPort,private readonly registry:TenantRegistry) {}
  async run<T>(token:string,work:()=>Promise<T>):Promise<T> {
    invariant(typeof token==='string' && token.length>0,'AUTH.TENANT.TOKEN_REQUIRED');
    invariant(!this.storage.getStore()?.active,'AUTH.TENANT.NESTED_CONTEXT_DENIED');
    const claims=await this.auth.verifyJwt(token);
    invariant(claims&&typeof claims==='object','AUTH.TENANT.INVALID_CLAIMS');
    const c=Object.freeze({subject:claims.subject,libraryId:claims.libraryId,branchId:claims.branchId,expiresAtMs:claims.expiresAtMs});
    invariant(uuid(c.subject)&&uuid(c.libraryId)&&(c.branchId===undefined||uuid(c.branchId))&&Number.isSafeInteger(c.expiresAtMs)&&c.expiresAtMs>Date.now(),'AUTH.TENANT.INVALID_CLAIMS');
    invariant(await this.auth.authorize(c)===true,'AUTH.TENANT.FORBIDDEN');
    const r=await this.registry.active(c.libraryId);
    invariant(c.expiresAtMs>Date.now(),'AUTH.TENANT.EXPIRED');
    const lease={scope:Object.freeze({...c,databaseIdentifier:r.databaseIdentifier,registryRevision:r.revision}),active:true};
    try {return await this.storage.run(lease,work);} finally {lease.active=false;}
  }
  current():Readonly<TenantScope> {
    const lease=this.storage.getStore();
    invariant(lease?.active&&lease.scope.expiresAtMs>Date.now(),'AUTH.TENANT.CONTEXT_REQUIRED');
    return lease.scope;
  }
}
