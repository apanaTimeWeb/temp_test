// RESPONSIBILITY: Dedicated helpers for expense category create/update/delete/seed-defaults (keeps AdminAccountingExpensesService <= 300L).
// FLOW: AdminAccountingExpensesService -> category.helper -> Repository

import { randomUUID } from 'node:crypto';
import { HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { ADMIN_ACCOUNTING_DEFAULT_EXPENSE_CATEGORY_PRESETS, ADMIN_ACCOUNTING_EXPENSES_DEFAULT_CURRENCY, ADMIN_ACCOUNTING_EXPENSES_MESSAGES } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';
import { ADMIN_ACCOUNTING_EXPENSES_EVENTS } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses-events.constants.js';
import { AdminAccountingExpenseCategoryCreateDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses-category-create.dto.js';
import { AdminAccountingExpenseCategoryUpdateDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses-category-update.dto.js';
import { AdminAccountingExpensesValidationException } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-exceptions/admin-accounting-expenses.exceptions.js';
import { AdminAccountingExpensesRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess, ValidationErrorItem } from '@/core/types/api-response.types.js';
import type { AdminAccountingExpenseCategoryDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

interface CategoryCtx { ds: DataSource; repository: AdminAccountingExpensesRepository; libraryId: string; actorId: string | null; actorRole?: string; }

const runTx = <T>(ds: DataSource, fn: (m: EntityManager) => Promise<T>) => (typeof ds.transaction === 'function' ? ds.transaction(fn) : fn(ds.manager));

function validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
  if (!rawInput || typeof rawInput !== 'object') throw new AdminAccountingExpensesValidationException('Invalid category payload');
  const dto = plainToInstance(cls, rawInput);
  const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
  if (errors.length > 0) {
    const items: ValidationErrorItem[] = errors.flatMap((e) => Object.values(e.constraints ?? {}).map((message) => ({ field: e.property, message })));
    throw new AdminAccountingExpensesValidationException('Validation failed', items);
  }
  return dto;
}

async function recordCategoryEvent(
  manager: EntityManager,
  ctx: CategoryCtx,
  requestId: string,
  operation: string,
  eventType: string,
  cat: { id: string; name: string },
  oldValue: Record<string, unknown> | null,
  newValue: Record<string, unknown>,
  detail: string,
): Promise<void> {
  await ctx.repository.insertAuditLog(manager, { libraryId: ctx.libraryId, actorId: ctx.actorId, actorRole: ctx.actorRole ?? 'ADMIN', operation, resourceId: cat.id, requestId, oldValue, newValue, detail });
  await ctx.repository.insertOutboxEvent(manager, { eventId: randomUUID(), eventType, aggregateId: cat.id, payload: { eventType, libraryId: ctx.libraryId, categoryId: cat.id, name: cat.name, actorId: ctx.actorId, requestId } });
}

export async function executeCreateExpenseCategory(params: CategoryCtx & { rawInput: unknown }): Promise<ApiSuccess<AdminAccountingExpenseCategoryDomain>> {
  const dto = validateDto(AdminAccountingExpenseCategoryCreateDto, params.rawInput);
  const requestId = randomUUID();
  const data = await runTx(params.ds, async (manager) => {
    const created = await params.repository.createCategory(manager, { libraryId: params.libraryId, name: dto.name.trim(), color: dto.color?.trim() || '#6366f1', budgetMinor: dto.budgetMinor ?? 0, currency: dto.currency ?? ADMIN_ACCOUNTING_EXPENSES_DEFAULT_CURRENCY });
    await recordCategoryEvent(manager, params, requestId, 'EXPENSE_CATEGORY_CREATED', ADMIN_ACCOUNTING_EXPENSES_EVENTS.CATEGORY_CREATED, created, null, { name: created.name, color: created.color }, 'Custom expense category created');
    return created;
  });
  return { success: true, message: ADMIN_ACCOUNTING_EXPENSES_MESSAGES.CATEGORY_CREATED, data, requestId, statusCode: HttpStatus.CREATED };
}

export async function executeUpdateExpenseCategory(params: CategoryCtx & { categoryId: string; rawInput: unknown }): Promise<ApiSuccess<AdminAccountingExpenseCategoryDomain>> {
  const dto = validateDto(AdminAccountingExpenseCategoryUpdateDto, params.rawInput);
  if (dto.name === undefined && dto.color === undefined && dto.budgetMinor === undefined) throw new AdminAccountingExpensesValidationException('At least one category field must be provided');
  const requestId = randomUUID();
  const data = await runTx(params.ds, async (manager) => {
    const { previous, updated } = await params.repository.updateCategory(manager, { libraryId: params.libraryId, categoryId: params.categoryId, ...(dto.name !== undefined ? { name: dto.name.trim() } : {}), ...(dto.color !== undefined ? { color: dto.color.trim() } : {}), ...(dto.budgetMinor !== undefined ? { budgetMinor: dto.budgetMinor } : {}) });
    await recordCategoryEvent(manager, params, requestId, 'EXPENSE_CATEGORY_UPDATED', ADMIN_ACCOUNTING_EXPENSES_EVENTS.CATEGORY_UPDATED, updated, { name: previous.name, color: previous.color }, { name: updated.name, color: updated.color }, 'Expense category updated');
    return updated;
  });
  return { success: true, message: ADMIN_ACCOUNTING_EXPENSES_MESSAGES.CATEGORY_UPDATED, data, requestId, statusCode: HttpStatus.OK };
}

export async function executeDeleteExpenseCategory(params: CategoryCtx & { categoryId: string }): Promise<ApiSuccess<{ id: string }>> {
  const requestId = randomUUID();
  const data = await runTx(params.ds, async (manager) => {
    const deleted = await params.repository.softDeleteCategory(manager, params.libraryId, params.categoryId);
    await recordCategoryEvent(manager, params, requestId, 'EXPENSE_CATEGORY_DELETED', ADMIN_ACCOUNTING_EXPENSES_EVENTS.CATEGORY_DELETED, deleted, { name: deleted.name, color: deleted.color }, { deleted: true }, 'Expense category soft-deleted');
    return { id: deleted.id };
  });
  return { success: true, message: ADMIN_ACCOUNTING_EXPENSES_MESSAGES.CATEGORY_DELETED, data, requestId, statusCode: HttpStatus.OK };
}

export async function executeSeedDefaultExpenseCategories(params: CategoryCtx & { currency?: string }): Promise<ApiSuccess<{ createdCount: number; categories: AdminAccountingExpenseCategoryDomain[] }>> {
  const requestId = randomUUID();
  const safeCurrency = params.currency && /^[A-Z]{3}$/.test(params.currency.trim().toUpperCase()) ? params.currency.trim().toUpperCase() : ADMIN_ACCOUNTING_EXPENSES_DEFAULT_CURRENCY;
  const data = await runTx(params.ds, async (manager) => {
    const created = await params.repository.seedDefaultCategories(manager, params.libraryId, safeCurrency, ADMIN_ACCOUNTING_DEFAULT_EXPENSE_CATEGORY_PRESETS);
    for (const cat of created) {
      await params.repository.insertAuditLog(manager, { libraryId: params.libraryId, actorId: params.actorId, actorRole: params.actorRole ?? 'ADMIN', operation: 'EXPENSE_CATEGORY_CREATED', resourceId: cat.id, requestId, oldValue: null, newValue: { name: cat.name, color: cat.color, preset: true }, detail: 'Default expense category seeded' });
    }
    return { createdCount: created.length, categories: await params.repository.listCategories(manager, params.libraryId) };
  });
  return { success: true, message: ADMIN_ACCOUNTING_EXPENSES_MESSAGES.CATEGORIES_SEEDED, data, requestId, statusCode: HttpStatus.OK };
}
