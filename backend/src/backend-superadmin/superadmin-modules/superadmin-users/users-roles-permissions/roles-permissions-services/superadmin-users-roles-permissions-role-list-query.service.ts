// RESPONSIBILITY: Application service for users-roles-permissions (role list query): orchestrates CorePlatformCommandPolicyService, CoreAuthorizationRoleReadRepository; owns no SQL (Rule 7).
// FLOW: controller/service callers -> SuperadminUsersRolesListQueryService -> CorePlatformCommandPolicyService | CoreAuthorizationRoleReadRepository

// Internal candidate only; trusted host must bind the approved platform permission key.

import {invariant} from '@/core/database/database-policy.js';

import type {PermissionTransaction} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
import type {CorePlatformCommandPolicyService} from '@/core/authorization/services/core-platform-command-policy.service.js';
import type {CoreAuthorizationRoleReadRepository} from '@/core/authorization/repositories/core-authorization-role-read.repository.js';

/**
 * superadmin-users-roles-permissions-role-list-query.service implementation.
 */
export class SuperadminUsersRolesListQueryService{
 constructor(private readonly policy:CorePlatformCommandPolicyService,private readonly repository:CoreAuthorizationRoleReadRepository,private readonly permissionKey:string){}
 async list(tx:PermissionTransaction,token:unknown,page:number,pageSize:number){
  const grant=await this.policy.authorize(tx,token,this.permissionKey,false);
  const result=await this.repository.list(tx,page,pageSize);
  invariant(tx.queryRunner?.isTransactionActive===true&&grant.expiresAtMs>Date.now(),'AUTH.PLATFORM.SESSION_INVALID');
  return result;
 }
}
