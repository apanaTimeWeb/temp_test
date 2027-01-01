// RESPONSIBILITY: Inserts, updates, soft-deletes, and idempotently seeds tenant-scoped expense category rows (keeps write repo <= 200L).
// FLOW: AdminAccountingExpensesRepository -> category-write.helper -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
import { AdminAccountingExpensesCategoryNotFoundException, AdminAccountingExpensesConflictException, AdminAccountingExpensesTransactionFailedException } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-exceptions/admin-accounting-expenses.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { AdminAccountingExpenseCategoryDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

export interface CreateExpenseCategoryInput { readonly libraryId: string; readonly name: string; readonly color: string; readonly budgetMinor: number; readonly currency: string; }
export interface UpdateExpenseCategoryInput { readonly libraryId: string; readonly categoryId: string; readonly name?: string; readonly color?: string; readonly budgetMinor?: number; }

type CatRow = { id: string; library_id: string; name: string; color: string };
const toCat = (r: CatRow): AdminAccountingExpenseCategoryDomain => ({ id: r.id, libraryId: r.library_id, name: r.name, color: r.color });

async function lockActiveCategory(manager: EntityManager, libraryId: string, categoryId: string): Promise<AdminAccountingExpenseCategoryDomain> {
  const existing = (await manager.query(
    `SELECT id::text AS id, library_id::text AS library_id, name, COALESCE(NULLIF(TRIM(color), ''), '#6366f1') AS color
       FROM public.admin_expense_categories WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL AND COALESCE(is_active, true) = true LIMIT 1 FOR UPDATE`,
    [categoryId, libraryId],
  )) as CatRow[];
  if (!existing[0]) throw new AdminAccountingExpensesCategoryNotFoundException();
  return toCat(existing[0]);
}

export async function insertExpenseCategoryRow(manager: EntityManager, input: CreateExpenseCategoryInput): Promise<AdminAccountingExpenseCategoryDomain> {
  const rows = extractReturningRows<CatRow>(await manager.query(
    `INSERT INTO public.admin_expense_categories (id, library_id, name, color, budget_minor, currency, is_active, revision)
     VALUES ($1::uuid, $2::uuid, $3, $4, $5::bigint, $6, true, 0) RETURNING id::text AS id, library_id::text AS library_id, name, color`,
    [randomUUID(), input.libraryId, input.name, input.color, String(input.budgetMinor), input.currency],
  ));
  if (!rows[0]) throw new AdminAccountingExpensesTransactionFailedException();
  return toCat(rows[0]);
}

export async function updateExpenseCategoryRow(
  manager: EntityManager,
  input: UpdateExpenseCategoryInput,
): Promise<{ previous: AdminAccountingExpenseCategoryDomain; updated: AdminAccountingExpenseCategoryDomain }> {
  const previous = await lockActiveCategory(manager, input.libraryId, input.categoryId);
  const rows = extractReturningRows<CatRow>(await manager.query(
    `UPDATE public.admin_expense_categories SET name = COALESCE($3, name), color = COALESCE($4, color), budget_minor = COALESCE($5::bigint, budget_minor), revision = revision + 1, updated_at = NOW()
      WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL RETURNING id::text AS id, library_id::text AS library_id, name, color`,
    [input.categoryId, input.libraryId, input.name ?? null, input.color ?? null, input.budgetMinor !== undefined ? String(input.budgetMinor) : null],
  ));
  if (!rows[0]) throw new AdminAccountingExpensesTransactionFailedException();
  return { previous, updated: toCat(rows[0]) };
}

export async function softDeleteExpenseCategoryRow(manager: EntityManager, libraryId: string, categoryId: string): Promise<AdminAccountingExpenseCategoryDomain> {
  const previous = await lockActiveCategory(manager, libraryId, categoryId);
  const refs = (await manager.query(`SELECT 1 FROM public.admin_expenses WHERE library_id = $1::uuid AND category_id = $2::uuid AND deleted_at IS NULL LIMIT 1`, [libraryId, categoryId])) as unknown[];
  if (refs.length > 0) throw new AdminAccountingExpensesConflictException('Cannot delete category because active expenses reference it.');
  await manager.query(`UPDATE public.admin_expense_categories SET is_active = false, deleted_at = NOW(), revision = revision + 1, updated_at = NOW() WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL`, [categoryId, libraryId]);
  return previous;
}

export async function seedDefaultExpenseCategoryRows(
  manager: EntityManager,
  libraryId: string,
  currency: string,
  presets: ReadonlyArray<{ readonly name: string; readonly color: string }>,
): Promise<AdminAccountingExpenseCategoryDomain[]> {
  const created: AdminAccountingExpenseCategoryDomain[] = [];
  for (const preset of presets) {
    const existing = (await manager.query(`SELECT id::text AS id FROM public.admin_expense_categories WHERE library_id = $1::uuid AND LOWER(BTRIM(name)) = LOWER(BTRIM($2)) AND deleted_at IS NULL LIMIT 1`, [libraryId, preset.name])) as Array<{ id: string }>;
    if (existing[0]) continue;
    const rows = extractReturningRows<CatRow>(await manager.query(
      `INSERT INTO public.admin_expense_categories (id, library_id, name, color, budget_minor, currency, is_active, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4, 0, $5, true, 0) ON CONFLICT DO NOTHING RETURNING id::text AS id, library_id::text AS library_id, name, color`,
      [randomUUID(), libraryId, preset.name, preset.color, currency],
    ));
    if (rows[0]) created.push(toCat(rows[0]));
  }
  return created;
}
