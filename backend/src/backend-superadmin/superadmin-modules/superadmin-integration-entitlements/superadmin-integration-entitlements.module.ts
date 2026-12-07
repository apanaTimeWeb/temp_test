import { Module } from '@nestjs/common';
import { IntegrationEntitlementsPlanAccessModule } from './integration-entitlements-plan-access/integration-entitlements-plan-access.module.ts';

@Module({
  imports: [IntegrationEntitlementsPlanAccessModule],
  exports: [IntegrationEntitlementsPlanAccessModule],
})
export class SuperadminIntegrationEntitlementsModule {}
