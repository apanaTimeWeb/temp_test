// RESPONSIBILITY: Pure NestJS Domain Aggregator Module for superadmin-libraries (Rule 0A.2 Domain Quarantine).
// FLOW: Host AppModule -> superadmin-libraries.module.ts -> autonomous child submodule modules.

import { Module } from '@nestjs/common';
import { LibrariesOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/libraries-overview.module.js';

/**
 * Pure Domain Aggregator Module for `superadmin-libraries`.
 * Intent: Compose autonomous sub-modules (`libraries-overview`, `libraries-onboarding-setup`, `libraries-profile-configuration`) with zero root business logic.
 * Edge Cases: Onboarding & Profile modules can be registered dynamically via their runtime factories cleanly.
 * Side Effects: None.
 * AI Notes: Compliant with Rule 0A.2 Domain Quarantine.
 */
@Module({
  imports: [LibrariesOverviewModule],
  exports: [LibrariesOverviewModule],
})
export class SuperadminLibrariesModule {}
