// RESPONSIBILITY: Construct the owner-local runtime candidate from real initialized host infrastructure.
// FLOW: callers in plans-pricing-catalog -> superadmin-plans-pricing-catalog-runtime.factory.ts

// Explicit trusted configuration only; does not register routes, seed roles, or enable redemption.

import { InternalServerErrorException } from '@nestjs/common';

import {CorePlatformPermissionEvidenceRepository} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
import {CorePlatformCommandPolicyService,type VerifiedPlatformIdentityPort,type PlatformPolicyConfiguration} from '@/core/authorization/services/core-platform-command-policy.service.js';
import {CoreIdempotencyTransactionRepository} from '@/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import {CoreIdempotencyCommandService} from '@/core/idempotency/services/core-idempotency-command.service.js';
import {CoreIdempotencyRedisLeaseService,type RedisLeaseCommandPort} from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';
import {CoreResourceChangeOutboxRepository} from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';

import {SuperadminPlansPricingCatalogWriteRepository,type WriteTransaction} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-write.repository.js';
import {SuperadminPlansPricingCatalogActivationService,type PlanActivationConfiguration,type PlanDependencyEvidence} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-activation.service.js';
import {SuperadminPlansPricingCatalogQueryActivationService} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-query-activation.service.js';

import type {DataSource} from 'typeorm';

export interface PlanRuntimeConfiguration {
 readonly masterDatabase:string;
 readonly command:PlanActivationConfiguration;
 readonly query:{readonly listPermission:string;readonly detailPermission:string};
 readonly platform:PlatformPolicyConfiguration;
 readonly redis:{readonly namespace:string;readonly ttlMs:number};
}
export async function bindSuperadminPlansPricingCatalogRuntime(source:DataSource,identity:VerifiedPlatformIdentityPort,redis:RedisLeaseCommandPort,config:PlanRuntimeConfiguration,reportLeaseIssue:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void,dependencies:PlanDependencyEvidence){
 const {masterDatabase}=config;
 const permissions=[config.command.createPermission,config.command.replacePermission,config.query.listPermission,config.query.detailPermission];
 if(!permissions.every(p=>config.platform.permissions.includes(p)))throw new InternalServerErrorException('PLAN.RUNTIME.PERMISSION_CONFIG_MISMATCH');
 const transactions=await CoreIdempotencyTransactionRepository.bind(source,masterDatabase);
 const authority=new CorePlatformCommandPolicyService(identity,new CorePlatformPermissionEvidenceRepository(masterDatabase),config.platform);
 const retry=new CoreIdempotencyCommandService<WriteTransaction>(new CoreIdempotencyRedisLeaseService(redis,config.redis),transactions,reportLeaseIssue);
 
 return Object.freeze({
  commands:new SuperadminPlansPricingCatalogActivationService(masterDatabase,new SuperadminPlansPricingCatalogWriteRepository(masterDatabase),authority,retry,new CoreResourceChangeOutboxRepository(masterDatabase),dependencies,config.command),
  queries:new SuperadminPlansPricingCatalogQueryActivationService(source,masterDatabase,authority,config.query)
 });
}
