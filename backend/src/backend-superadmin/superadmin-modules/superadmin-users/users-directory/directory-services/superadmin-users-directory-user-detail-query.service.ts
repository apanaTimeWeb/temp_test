// RESPONSIBILITY: Application service for users-directory (user detail query): orchestrates CorePlatformCommandPolicyService, CoreIdentityAccountReadRepository; owns no SQL (Rule 7).
// FLOW: controller/service callers -> SuperadminUsersDirectoryDetailQueryService -> CorePlatformCommandPolicyService | CoreIdentityAccountReadRepository

// Internal candidate only; trusted host must bind the approved platform permission key.

import {invariant} from '@/core/database/database-policy.js';

import type {PermissionTransaction} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
import type {CorePlatformCommandPolicyService} from '@/core/authorization/services/core-platform-command-policy.service.js';
import type {CoreIdentityAccountReadRepository} from '@/core/identity/repositories/core-identity-account-read.repository.js';

/**
 * superadmin-users-directory-user-detail-query.service implementation.
 */
export class SuperadminUsersDirectoryDetailQueryService{
 constructor(private readonly policy:CorePlatformCommandPolicyService,private readonly repository:CoreIdentityAccountReadRepository,private readonly permissionKey:string){}
 async detail(tx:PermissionTransaction,token:unknown,id:string){
  const grant=await this.policy.authorize(tx,token,this.permissionKey,false);
  const result=await this.repository.detail(tx,id);
  invariant(tx.queryRunner?.isTransactionActive===true&&grant.expiresAtMs>Date.now(),'AUTH.PLATFORM.SESSION_INVALID');
  return result;
 }
}
