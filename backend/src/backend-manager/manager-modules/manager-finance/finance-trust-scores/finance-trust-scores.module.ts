// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-trust-scores (Rule 0A.2).
// FLOW: manager domain aggregator module -> FinanceTrustScoresModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerFinanceTrustScoresQueryController } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-controllers/manager-finance-trust-scores.controller.js';
import { ManagerFinanceTrustScoresRepository } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-repositories/manager-finance-trust-scores.repository.js';
import { ManagerFinanceTrustScoresService } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-services/manager-finance-trust-scores.service.js';

@Module({
  controllers: [ManagerFinanceTrustScoresQueryController],
  providers: [ManagerFinanceTrustScoresRepository, ManagerFinanceTrustScoresService],
  exports: [ManagerFinanceTrustScoresService],
})
export class FinanceTrustScoresModule {}
