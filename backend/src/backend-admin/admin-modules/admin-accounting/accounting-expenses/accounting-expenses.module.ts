// RESPONSIBILITY: Autonomous NestJS sub-module definition for accounting-expenses.
import { Module } from '@nestjs/common';
import {
  AdminAccountingExpensesCommandController,
  AdminAccountingExpensesQueryController,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-controllers/admin-accounting-expenses.controller.js';
import { AdminAccountingExpensesRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses.repository.js';
import { AdminAccountingExpensesService } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-services/admin-accounting-expenses.service.js';

@Module({
  controllers: [AdminAccountingExpensesQueryController, AdminAccountingExpensesCommandController],
  providers: [AdminAccountingExpensesRepository, AdminAccountingExpensesService],
  exports: [AdminAccountingExpensesService],
})
export class AccountingExpensesModule {}
