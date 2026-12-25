// RESPONSIBILITY: TENANT_DB entity for expense categories & monthly budgets.
// FLOW: AdminAccountingExpensesExpenseEntity -> AdminAccountingExpensesCategoryEntity -> table admin_expense_categories

import { Check, Column, Entity, Unique } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity.js';

/**
 * TENANT_DB schema for branch/tenant expense categories.
 */
@Entity('admin_expense_categories')
@Unique('UQ_adm_exp_cat_gym_name', ['libraryId', 'name'])
@Check('CHK_adm_exp_cat_budget', 'budget_minor >= 0')
export class AdminAccountingExpensesCategoryEntity extends BaseTenantEntity {
  @Column({ name: 'name', type: 'varchar', length: 80, comment: 'Expense category name (Rent, Electricity, Salary, etc.).' })
  declare name: string;

  @Column({ name: 'color', type: 'varchar', length: 32, default: '#64748b', comment: 'Semantic hex color for category badge.' })
  declare color: string;

  @Column({ name: 'budget_minor', type: 'bigint', default: '0', comment: 'Monthly budget in minor units (Rule 109).' })
  declare budgetMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'is_active', type: 'boolean', default: true, comment: 'Active toggle for selectable categories.' })
  declare isActive: boolean;
}
