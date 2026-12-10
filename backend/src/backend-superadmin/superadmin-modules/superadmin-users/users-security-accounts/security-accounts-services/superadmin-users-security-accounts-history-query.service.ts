// RESPONSIBILITY: Internal authorized security history projection; no public contract or route activation.
// FLOW: controller/service callers -> SuperadminUsersSecurityAccountsHistoryQueryService -> CorePlatformCommandPolicyService | CoreIdentitySecurityHistoryRepository

import {invariant} from '@/core/database/database-policy.js';

import type {PermissionTransaction} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
import type {CorePlatformCommandPolicyService} from '@/core/authorization/services/core-platform-command-policy.service.js';
import type {CoreIdentitySecurityHistoryRepository} from '@/core/identity/repositories/core-identity-security-history.repository.js';

type Kind='sessions'|'logins'|'enrollments';
/**
 * superadmin-users-security-accounts-history-query.service implementation.
 */
export class SuperadminUsersSecurityAccountsHistoryQueryService {
 private readonly permissions:Readonly<Record<Kind,string>>;
 constructor(private readonly policy:CorePlatformCommandPolicyService,private readonly repository:CoreIdentitySecurityHistoryRepository,permissions:Record<Kind,string>){
  const {sessions,logins,enrollments}=permissions;const values=[sessions,logins,enrollments];invariant(values.every(v=>typeof v==='string'&&v.length>0)&&new Set(values).size===3,'IDENTITY.SECURITY_HISTORY.PERMISSION_CONFIG_INVALID');this.permissions=Object.freeze({sessions,logins,enrollments});
 }
 private async read(tx:PermissionTransaction,token:unknown,id:string,p:number,size:number,kind:Kind){
  const first=await this.policy.authorize(tx,token,this.permissions[kind],false);const result=await this.repository[kind](tx,id,p,size);
  const final=await this.policy.authorize(tx,token,this.permissions[kind],false);
  invariant(tx.queryRunner?.isTransactionActive===true&&first.actorId===final.actorId&&first.sessionId===final.sessionId&&first.expiresAtMs>Date.now()&&final.expiresAtMs>Date.now(),'AUTH.PLATFORM.SESSION_INVALID');return result;
 }
 sessions(tx:PermissionTransaction,token:unknown,id:string,p:number,size:number){return this.read(tx,token,id,p,size,'sessions');}
 logins(tx:PermissionTransaction,token:unknown,id:string,p:number,size:number){return this.read(tx,token,id,p,size,'logins');}
 enrollments(tx:PermissionTransaction,token:unknown,id:string,p:number,size:number){return this.read(tx,token,id,p,size,'enrollments');}
}
