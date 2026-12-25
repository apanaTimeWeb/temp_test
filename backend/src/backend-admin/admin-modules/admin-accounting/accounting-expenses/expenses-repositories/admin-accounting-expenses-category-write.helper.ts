// RESPONSIBILITY: Inserts a tenant-scoped custom expense category row (keeps write repo <= 200L).
// FLOW: AdminAccountingExpensesRepository.createCategory -> insertExpenseCategoryRow -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
import { AdminAccountingExpensesTransactionFailedException } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-exceptions/admin-accounting-expenses.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { AdminAccountingExpenseCategoryDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

export interface CreateExpenseCategoryInput {
  readonly libraryId: string;
  readonly name: string;
  readonly color: string;
  readonly budgetMinor: number;
  readonly currency: string;
}

export async function insertExpenseCategoryRow(
  manager: EntityManager,
  input: CreateExpenseCategoryInput,
): Promise<AdminAccountingExpenseCategoryDomain> {
  const rows = extractReturningRows<{ id: string; library_id: string; name: string; color: string }>(
    await manager.query(
      `INSERT INTO public.admin_expense_categories
         (id, library_id, name, color, budget_minor, currency, is_active, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4, $5::bigint, $6, true, 0)
       RETURNING id::text AS id, library_id::text AS library_id, name, color`,
      [randomUUID(), input.libraryId, input.name, input.color, String(input.budgetMinor), input.currency],
    ),
  );
  if (!rows[0]) throw new AdminAccountingExpensesTransactionFailedException();
  return {
    id: rows[0].id,
    libraryId: rows[0].library_id,
    name: rows[0].name,
    color: rows[0].color,
  };
}
