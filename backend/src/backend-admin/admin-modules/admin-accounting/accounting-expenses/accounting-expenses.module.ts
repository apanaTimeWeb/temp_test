// RESPONSIBILITY: Autonomous NestJS sub-module definition for accounting-expenses.
// FLOW: admin domain aggregator module -> AccountingExpensesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminAccountingExpensesQueryController } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-controllers/admin-accounting-expenses-query.controller.js';
import { AdminAccountingExpensesCommandController } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-controllers/admin-accounting-expenses-command.controller.js';
import { AdminAccountingExpensesRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses.repository.js';
import { AdminAccountingExpensesService } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-services/admin-accounting-expenses.service.js';

@Module({
  controllers: [AdminAccountingExpensesQueryController, AdminAccountingExpensesCommandController],
  providers: [AdminAccountingExpensesRepository, AdminAccountingExpensesService],
  exports: [AdminAccountingExpensesService],
})
export class AccountingExpensesModule {}
