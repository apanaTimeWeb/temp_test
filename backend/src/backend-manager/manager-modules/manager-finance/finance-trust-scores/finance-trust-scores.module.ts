// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-trust-scores (Rule 0A.2).
// FLOW: FinanceTrustScoresModule -> ManagerFinanceModule
import { Module } from '@nestjs/common';
import { ManagerFinanceTrustScoresQueryController } from './trust-scores-controllers/manager-finance-trust-scores.controller.ts';
import { ManagerFinanceTrustScoresRepository } from './trust-scores-repositories/manager-finance-trust-scores.repository.ts';
import { ManagerFinanceTrustScoresService } from './trust-scores-services/manager-finance-trust-scores.service.ts';

@Module({
  controllers: [ManagerFinanceTrustScoresQueryController],
  providers: [ManagerFinanceTrustScoresRepository, ManagerFinanceTrustScoresService],
  exports: [ManagerFinanceTrustScoresService],
})
export class FinanceTrustScoresModule {}
