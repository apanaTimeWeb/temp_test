// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-security-deposits (Rule 0A.2).
// FLOW: FinanceSecurityDepositsModule -> ManagerFinanceModule
import { Module } from '@nestjs/common';
import {
  ManagerFinanceSecurityDepositsCommandController,
  ManagerFinanceSecurityDepositsQueryController,
} from './security-deposits-controllers/manager-finance-security-deposits.controller.ts';
import { ManagerFinanceSecurityDepositsRepository } from './security-deposits-repositories/manager-finance-security-deposits.repository.ts';
import { ManagerFinanceSecurityDepositsService } from './security-deposits-services/manager-finance-security-deposits.service.ts';

@Module({
  controllers: [ManagerFinanceSecurityDepositsQueryController, ManagerFinanceSecurityDepositsCommandController],
  providers: [ManagerFinanceSecurityDepositsRepository, ManagerFinanceSecurityDepositsService],
  exports: [ManagerFinanceSecurityDepositsService],
})
export class FinanceSecurityDepositsModule {}
