import { Module } from '@nestjs/common';
import { SuperadminIntegrationEntitlementsPlanAccessController } from './plan-access-controllers/superadmin-integration-entitlements-plan-access.controller.ts';
import { SuperadminIntegrationEntitlementsPlanAccessService } from './plan-access-services/superadmin-integration-entitlements-plan-access.service.ts';

@Module({
  controllers: [SuperadminIntegrationEntitlementsPlanAccessController],
  providers: [SuperadminIntegrationEntitlementsPlanAccessService],
  exports: [SuperadminIntegrationEntitlementsPlanAccessService],
})
export class IntegrationEntitlementsPlanAccessModule {}
