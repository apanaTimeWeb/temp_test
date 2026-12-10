// RESPONSIBILITY: Construct the owner-local runtime candidate from real initialized host infrastructure.
// FLOW: callers in plans-promotions -> superadmin-plans-promotions-runtime.factory.ts

// Explicit trusted configuration only; does not register routes, seed roles, or enable redemption.

import { InternalServerErrorException } from '@nestjs/common';

import {CorePlatformPermissionEvidenceRepository} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
import {CorePlatformCommandPolicyService,type VerifiedPlatformIdentityPort,type PlatformPolicyConfiguration} from '@/core/authorization/services/core-platform-command-policy.service.js';
import {CoreIdempotencyTransactionRepository} from '@/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import {CoreIdempotencyCommandService} from '@/core/idempotency/services/core-idempotency-command.service.js';
import {CoreIdempotencyRedisLeaseService,type RedisLeaseCommandPort} from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';
import {CoreResourceChangeOutboxRepository} from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';

import {SuperadminPlansPromotionsWriteRepository,type WriteTransaction} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-write.repository.js';
import {SuperadminPlansPromotionsActivationService,type PromotionActivationConfiguration,type PromotionDependencyEvidence} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-activation.service.js';
import {SuperadminPlansPromotionsQueryActivationService} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-query-activation.service.js';
import {SuperadminPlansPromotionsRedemptionReferenceRepository} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-redemption-reference.repository.js';

import type {DataSource} from 'typeorm';

export interface PromotionRuntimeConfiguration {
 readonly masterDatabase:string;
 readonly command:PromotionActivationConfiguration;
 readonly query:{readonly listPermission:string;readonly detailPermission:string};
 readonly platform:PlatformPolicyConfiguration;
 readonly redis:{readonly namespace:string;readonly ttlMs:number};
}
export async function bindSuperadminPlansPromotionsRuntime(source:DataSource,identity:VerifiedPlatformIdentityPort,redis:RedisLeaseCommandPort,config:PromotionRuntimeConfiguration,reportLeaseIssue:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void){
 const {masterDatabase}=config;
 const permissions=[config.command.createPermission,config.command.replacePermission,config.query.listPermission,config.query.detailPermission];
 if(!permissions.every(p=>config.platform.permissions.includes(p)))throw new InternalServerErrorException('PROMOTION.RUNTIME.PERMISSION_CONFIG_MISMATCH');
 const transactions=await CoreIdempotencyTransactionRepository.bind(source,masterDatabase);
 const authority=new CorePlatformCommandPolicyService(identity,new CorePlatformPermissionEvidenceRepository(masterDatabase),config.platform);
 const retry=new CoreIdempotencyCommandService<WriteTransaction>(new CoreIdempotencyRedisLeaseService(redis,config.redis),transactions,reportLeaseIssue);
 const dependencies:PromotionDependencyEvidence=new SuperadminPlansPromotionsRedemptionReferenceRepository(masterDatabase);
 return Object.freeze({
  commands:new SuperadminPlansPromotionsActivationService(masterDatabase,new SuperadminPlansPromotionsWriteRepository(masterDatabase),authority,retry,new CoreResourceChangeOutboxRepository(masterDatabase),dependencies,config.command),
  queries:new SuperadminPlansPromotionsQueryActivationService(source,masterDatabase,authority,config.query)
 });
}
