// RESPONSIBILITY: Autonomous NestJS sub-module definition for accounting-expenses.
import { Module } from '@nestjs/common';
import {
  AdminAccountingExpensesCommandController,
  AdminAccountingExpensesQueryController,
} from './expenses-controllers/admin-accounting-expenses.controller.ts';
import { AdminAccountingExpensesRepository } from './expenses-repositories/admin-accounting-expenses.repository.ts';
import { AdminAccountingExpensesService } from './expenses-services/admin-accounting-expenses.service.ts';

@Module({
  controllers: [AdminAccountingExpensesQueryController, AdminAccountingExpensesCommandController],
  providers: [AdminAccountingExpensesRepository, AdminAccountingExpensesService],
  exports: [AdminAccountingExpensesService],
})
export class AccountingExpensesModule {}
