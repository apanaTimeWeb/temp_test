// RESPONSIBILITY: Pure aggregator NestJS module for manager-seats (Rule 0A.2 Domain Quarantine).
// FLOW: manager domain aggregator module -> ManagerSeatsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SeatsHistoryModule } from '@/backend-manager/manager-modules/manager-seats/seats-history/seats-history.module.js';
import { SeatsMatrixModule } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/seats-matrix.module.js';

@Module({
  imports: [SeatsHistoryModule, SeatsMatrixModule],
  exports: [SeatsHistoryModule, SeatsMatrixModule],
})
export class ManagerSeatsModule {}
