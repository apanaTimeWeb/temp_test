// RESPONSIBILITY: Superadmin module artifact for superadmin-integration-entitlements.module.ts.
import { Module } from '@nestjs/common';
import { IntegrationEntitlementsPlanAccessModule } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/integration-entitlements-plan-access.module.js';

@Module({
  imports: [IntegrationEntitlementsPlanAccessModule],
  exports: [IntegrationEntitlementsPlanAccessModule],
})
export class SuperadminIntegrationEntitlementsModule {}
