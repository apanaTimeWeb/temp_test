// RESPONSIBILITY: Internal authorized security history projection; no public contract or route activation.
import {invariant} from '../../../../../core/database/database-policy.ts';
import type {PermissionTransaction} from '../../../../../core/authorization/repositories/core-platform-permission-evidence.repository.ts';
import type {CorePlatformCommandPolicyService} from '../../../../../core/authorization/services/core-platform-command-policy.service.ts';
import type {CoreIdentitySecurityHistoryRepository} from '../../../../../core/identity/repositories/core-identity-security-history.repository.ts';
type Kind='sessions'|'logins'|'enrollments';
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
