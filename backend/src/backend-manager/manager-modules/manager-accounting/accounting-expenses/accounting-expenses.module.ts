// RESPONSIBILITY: Autonomous sub-module NestJS registration for accounting-expenses (Rule 0A.2).
// FLOW: manager domain aggregator module -> AccountingExpensesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerAccountingExpensesQueryController } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-controllers/manager-accounting-expenses-query.controller.js';
import { ManagerAccountingExpensesCommandController } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-controllers/manager-accounting-expenses-command.controller.js';
import { ManagerAccountingExpensesReadRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-repositories/manager-accounting-expenses-read.repository.js';
import { ManagerAccountingExpensesRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-repositories/manager-accounting-expenses.repository.js';
import { ManagerAccountingExpensesService } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-services/manager-accounting-expenses.service.js';

@Module({
  controllers: [ManagerAccountingExpensesQueryController, ManagerAccountingExpensesCommandController],
  providers: [ManagerAccountingExpensesReadRepository, ManagerAccountingExpensesRepository, ManagerAccountingExpensesService],
  exports: [ManagerAccountingExpensesService],
})
export class AccountingExpensesModule {}
