// RESPONSIBILITY: Autonomous sub-module NestJS registration for accounting-expenses (Rule 0A.2).
// FLOW: AccountingExpensesModule -> ManagerAccountingModule
import { Module } from '@nestjs/common';
import {
  ManagerAccountingExpensesCommandController,
  ManagerAccountingExpensesQueryController,
} from './expenses-controllers/manager-accounting-expenses.controller.ts';
import { ManagerAccountingExpensesRepository } from './expenses-repositories/manager-accounting-expenses.repository.ts';
import { ManagerAccountingExpensesService } from './expenses-services/manager-accounting-expenses.service.ts';

@Module({
  controllers: [ManagerAccountingExpensesQueryController, ManagerAccountingExpensesCommandController],
  providers: [ManagerAccountingExpensesRepository, ManagerAccountingExpensesService],
  exports: [ManagerAccountingExpensesService],
})
export class AccountingExpensesModule {}
