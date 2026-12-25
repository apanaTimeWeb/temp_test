// RESPONSIBILITY: Dedicated helper for creating custom expense categories atomically (keeps AdminAccountingExpensesService <= 300L).
// FLOW: AdminAccountingExpensesService.createCategory -> executeCreateExpenseCategory -> WriteRepository

import { randomUUID } from 'node:crypto';
import { HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  ADMIN_ACCOUNTING_EXPENSES_DEFAULT_CURRENCY,
  ADMIN_ACCOUNTING_EXPENSES_MESSAGES,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';
import { ADMIN_ACCOUNTING_EXPENSES_EVENTS } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses-events.constants.js';
import { AdminAccountingExpenseCategoryCreateDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses-category-create.dto.js';
import { AdminAccountingExpensesValidationException } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-exceptions/admin-accounting-expenses.exceptions.js';
import { AdminAccountingExpensesRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess, ValidationErrorItem } from '@/core/types/api-response.types.js';
import type { AdminAccountingExpenseCategoryDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

export async function executeCreateExpenseCategory(params: {
  ds: DataSource;
  repository: AdminAccountingExpensesRepository;
  libraryId: string;
  actorId: string | null;
  actorRole?: string;
  rawInput: unknown;
}): Promise<ApiSuccess<AdminAccountingExpenseCategoryDomain>> {
  if (!params.rawInput || typeof params.rawInput !== 'object') {
    throw new AdminAccountingExpensesValidationException('Invalid category payload');
  }
  const dto = plainToInstance(AdminAccountingExpenseCategoryCreateDto, params.rawInput);
  const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
  if (errors.length > 0) {
    const items: ValidationErrorItem[] = errors.flatMap((e) =>
      Object.values(e.constraints ?? {}).map((message) => ({ field: e.property, message })),
    );
    throw new AdminAccountingExpensesValidationException('Validation failed', items);
  }
  const requestId = randomUUID();
  const run = async (manager: EntityManager): Promise<AdminAccountingExpenseCategoryDomain> => {
    const created = await params.repository.createCategory(manager, {
      libraryId: params.libraryId,
      name: dto.name.trim(),
      color: dto.color?.trim() || '#6366f1',
      budgetMinor: dto.budgetMinor ?? 0,
      currency: dto.currency ?? ADMIN_ACCOUNTING_EXPENSES_DEFAULT_CURRENCY,
    });
    await params.repository.insertAuditLog(manager, {
      libraryId: params.libraryId,
      actorId: params.actorId,
      actorRole: params.actorRole ?? 'ADMIN',
      operation: 'EXPENSE_CATEGORY_CREATED',
      resourceId: created.id,
      requestId,
      oldValue: null,
      newValue: { name: created.name, color: created.color },
      detail: 'Custom expense category created',
    });
    await params.repository.insertOutboxEvent(manager, {
      eventId: randomUUID(),
      eventType: ADMIN_ACCOUNTING_EXPENSES_EVENTS.CATEGORY_CREATED,
      aggregateId: created.id,
      payload: {
        eventType: ADMIN_ACCOUNTING_EXPENSES_EVENTS.CATEGORY_CREATED,
        libraryId: params.libraryId,
        categoryId: created.id,
        name: created.name,
        actorId: params.actorId,
        requestId,
      },
    });
    return created;
  };
  const created = typeof params.ds.transaction === 'function' ? await params.ds.transaction(run) : await run(params.ds.manager);
  return {
    success: true,
    message: ADMIN_ACCOUNTING_EXPENSES_MESSAGES.CATEGORY_CREATED,
    data: created,
    requestId,
    statusCode: HttpStatus.CREATED,
  };
}
