// RESPONSIBILITY: Pure aggregator NestJS module for manager-seats (Rule 0A.2 Domain Quarantine).
// FLOW: ManagerSeatsModule -> BackendManagerModule
import { Module } from '@nestjs/common';
import { SeatsHistoryModule } from './seats-history/seats-history.module.ts';
import { SeatsMatrixModule } from './seats-matrix/seats-matrix.module.ts';

@Module({
  imports: [SeatsHistoryModule, SeatsMatrixModule],
  exports: [SeatsHistoryModule, SeatsMatrixModule],
})
export class ManagerSeatsModule {}
