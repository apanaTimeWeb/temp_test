// RESPONSIBILITY: Superadmin module artifact for integration-entitlements-plan-access.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminIntegrationEntitlementsPlanAccessQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-controllers/superadmin-integration-entitlements-plan-access-query.controller.js';
import { SuperadminIntegrationEntitlementsPlanAccessCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-controllers/superadmin-integration-entitlements-plan-access-command.controller.js';
import { SuperadminIntegrationEntitlementsPlanAccessService } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-services/superadmin-integration-entitlements-plan-access.service.js';
import { SuperadminIntegrationEntitlementsPlanAccessReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-repositories/superadmin-integration-entitlements-plan-access-read.repository.js';

@Module({
  controllers: [SuperadminIntegrationEntitlementsPlanAccessQueryController, SuperadminIntegrationEntitlementsPlanAccessCommandController],
  providers: [SuperadminIntegrationEntitlementsPlanAccessReadRepository, SuperadminIntegrationEntitlementsPlanAccessService],
  exports: [SuperadminIntegrationEntitlementsPlanAccessService],
})
export class IntegrationEntitlementsPlanAccessModule {}
