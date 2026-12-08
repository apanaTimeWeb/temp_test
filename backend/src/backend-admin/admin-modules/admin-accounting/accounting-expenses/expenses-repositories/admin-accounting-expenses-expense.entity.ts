// RESPONSIBILITY: TENANT_DB entity for branch operating expenses.
// FLOW: AdminAccountingExpensesRepository -> AdminAccountingExpensesExpenseEntity -> PostgreSQL (admin_expenses).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminAccountingExpensesCategoryEntity } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-category.entity.js';

export enum AdminExpensePaymentMode {
  CASH = 'CASH',
  UPI = 'UPI',
  CARD = 'CARD',
  BANK = 'BANK',
}

export enum AdminExpenseApprovalStatus {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

/**
 * TENANT_DB schema for recorded operating expenses.
 */
@Entity('admin_expenses')
@Index('IDX_adm_exp_gym_branch_date', ['gymId', 'branchId', 'expenseDate'])
@Check('CHK_adm_exp_amt_pos', 'amount_minor > 0')
export class AdminAccountingExpensesExpenseEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_exp_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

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

  @Column({ name: 'voucher_no', type: 'varchar', length: 64, nullable: true, comment: 'Expense voucher number (e.g., EXP-DEL-26-001).' })
  declare voucherNo: string | null;

  @Column({ name: 'receipt_url', type: 'text', nullable: true, comment: 'Uploaded bill/receipt URL.' })
  declare receiptUrl: string | null;

  @Column({ name: 'is_petty_cash_request', type: 'boolean', default: false, comment: 'Whether paid/requested via petty cash.' })
  declare isPettyCashRequest: boolean;

  @Column({ name: 'requested_by', type: 'varchar', length: 120, nullable: true, comment: 'Staff member requesting approval.' })
  declare requestedBy: string | null;

  @Column({ name: 'status', type: 'enum', enum: AdminExpenseApprovalStatus, default: AdminExpenseApprovalStatus.APPROVED, comment: 'Expense approval status.' })
  declare status: AdminExpenseApprovalStatus;

  @Column({ name: 'rejection_reason', type: 'varchar', length: 255, nullable: true, comment: 'Reason when REJECTED.' })
  declare rejectionReason: string | null;

  @Column({ name: 'approved_by', type: 'varchar', length: 120, nullable: true, comment: 'Approving admin name.' })
  declare approvedBy: string | null;

  @Column({ name: 'approved_at', type: 'timestamptz', nullable: true, comment: 'Timestamp when expense was approved.' })
  declare approvedAt: Date | null;

  @Column({ name: 'notes', type: 'text', nullable: true, comment: 'Optional notes.' })
  declare notes: string | null;
}
