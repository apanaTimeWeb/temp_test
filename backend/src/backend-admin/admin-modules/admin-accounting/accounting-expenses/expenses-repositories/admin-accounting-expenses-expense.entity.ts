// RESPONSIBILITY: TENANT_DB entity for branch operating expenses.
// FLOW: AdminAccountingExpensesRepository -> AdminAccountingExpensesExpenseEntity -> PostgreSQL (admin_expenses).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { AdminAccountingExpensesCategoryEntity } from './admin-accounting-expenses-category.entity.js';

export enum AdminExpensePaymentMode {
  CASH = 'CASH',
  UPI = 'UPI',
  CARD = 'CARD',
  BANK = 'BANK',
}

/**
 * TENANT_DB schema for recorded operating expenses.
 */
@Entity('admin_expenses')
@Index('IDX_adm_exp_gym_branch_date', ['gymId', 'branchId', 'expenseDate'])
@Check('CHK_adm_exp_amt_pos', 'amount_minor > 0')
export class AdminAccountingExpensesExpenseEntity extends BaseBranchScopedEntity {
  @Column({ name: 'expense_date', type: 'date', comment: 'YYYY-MM-DD expense date (Rule 71).' })
  declare expenseDate: string;

  @Column({ name: 'category_id', type: 'uuid', nullable: true, comment: 'Optional category FK.' })
  declare categoryId: string | null;

  @ManyToOne(() => AdminAccountingExpensesCategoryEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'category_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_exp_category_id' })
  declare category?: AdminAccountingExpensesCategoryEntity | null;

  @Column({ name: 'category_name', type: 'varchar', length: 80, comment: 'Snapshot category label.' })
  declare categoryName: string;

  @Column({ name: 'description', type: 'varchar', length: 255, comment: 'Expense line description.' })
  declare description: string;

  @Column({ name: 'amount_minor', type: 'bigint', comment: 'Expense amount in minor units (Rule 109).' })
  declare amountMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'paid_by', type: 'varchar', length: 120, comment: 'Staff member paying expense.' })
  declare paidBy: string;

  @Column({ name: 'mode', type: 'enum', enum: AdminExpensePaymentMode, comment: 'Payment mode.' })
  declare mode: AdminExpensePaymentMode;

  @Column({ name: 'vendor_name', type: 'varchar', length: 120, nullable: true, comment: 'Optional vendor name.' })
  declare vendorName: string | null;

  @Column({ name: 'notes', type: 'text', nullable: true, comment: 'Optional notes.' })
  declare notes: string | null;
}
