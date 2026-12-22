// RESPONSIBILITY: Autonomous NestJS sub-module definition for accounting-expenses (Rule 0A.2, Rule 0E).
// FLOW: AdminAccountingDomainModule -> AccountingExpensesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminAccountingExpensesCommandController } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-controllers/admin-accounting-expenses-command.controller.js';
import { AdminAccountingExpensesQueryController } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-controllers/admin-accounting-expenses-query.controller.js';
import { AdminAccountingExpensesReadRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-read.repository.js';
import { AdminAccountingExpensesRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses.repository.js';
import { AdminAccountingExpensesWriteRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-write.repository.js';
import { AdminAccountingExpensesService } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-services/admin-accounting-expenses.service.js';

@Module({
  controllers: [AdminAccountingExpensesQueryController, AdminAccountingExpensesCommandController],
  providers: [
    AdminAccountingExpensesReadRepository,
    AdminAccountingExpensesWriteRepository,
    AdminAccountingExpensesRepository,
    AdminAccountingExpensesService,
  ],
  exports: [AdminAccountingExpensesService],
})
export class AccountingExpensesModule {}
