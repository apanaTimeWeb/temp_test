import { Module } from '@nestjs/common';
import { SuperadminIntegrationEntitlementsPlanAccessQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-controllers/superadmin-integration-entitlements-plan-access-query.controller.js';
import { SuperadminIntegrationEntitlementsPlanAccessCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-controllers/superadmin-integration-entitlements-plan-access-command.controller.js';
import { SuperadminIntegrationEntitlementsPlanAccessService } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-services/superadmin-integration-entitlements-plan-access.service.js';

@Module({
  controllers: [SuperadminIntegrationEntitlementsPlanAccessQueryController, SuperadminIntegrationEntitlementsPlanAccessCommandController],
  providers: [SuperadminIntegrationEntitlementsPlanAccessService],
  exports: [SuperadminIntegrationEntitlementsPlanAccessService],
})
export class IntegrationEntitlementsPlanAccessModule {}
