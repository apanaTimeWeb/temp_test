// RESPONSIBILITY: Sole owner of platform SaaS account; separate from operational TENANT_DB ledger.
// FLOW: repositories -> SuperadminAccountingFinancialLedgerAccountEntity -> table superadmin_accounting_ledger_accounts

import {Entity, Column, Check, Unique, Index, ManyToOne, OneToMany, JoinColumn} from 'typeorm';

import {BaseMasterEntity} from '@/core/entities/base-master.entity.js';

/**
 * Sole owner of platform SaaS account; separate from operational TENANT_DB ledger.
 * Maps persistence table `superadmin_accounting_ledger_accounts`.
 */
@Entity("superadmin_accounting_ledger_accounts")
@Check("CHK_superadmin_accounting_ledger_accounts_not_deleted", "deleted_at IS NULL")
@Check("CHK_superadmin_accounting_ledger_accounts_code", "account_code ~ '^[A-Z0-9_.-]{1,64}$'")
@Check("CHK_superadmin_accounting_ledger_accounts_type", "account_type IN ('ASSET','LIABILITY','EQUITY','REVENUE','EXPENSE')")
@Check("CHK_superadmin_accounting_ledger_accounts_currency", "currency ~ '^[A-Z]{3}$'")
@Check("CHK_superadmin_accounting_ledger_accounts_status", "status IN ('ACTIVE','INACTIVE')")
@Unique("UQ_superadmin_accounting_ledger_accounts_scope_code", ["libraryId","currency","accountCode"])
@Unique("UQ_superadmin_accounting_ledger_accounts_id_scope", ["id","libraryId","currency"])
@Index("IDX_superadmin_accounting_ledger_accounts_gym_status", ["libraryId","status"])
export class SuperadminAccountingFinancialLedgerAccountEntity extends BaseMasterEntity {
  @Column({ ...{"name":"library_id","type":"uuid","nullable":false} ,comment:"Persisted libraryId value for superadmin_accounting_ledger_accounts records."})
  declare libraryId: string;

  @Column({ ...{"name":"account_code","type":"text","nullable":false} ,comment:"Persisted accountCode value for superadmin_accounting_ledger_accounts records."})
  declare accountCode: string;

  @Column({ ...{"name":"account_type","type":"text","nullable":false} ,comment:"Persisted accountType value for superadmin_accounting_ledger_accounts records."})
  declare accountType: string;

  @Column({ ...{"name":"currency","type":"char","nullable":false,"length":3} ,comment:"Persisted currency value for superadmin_accounting_ledger_accounts records."})
  declare currency: string;

  @Column({ ...{"name":"status","type":"text","nullable":false} ,comment:"Persisted status value for superadmin_accounting_ledger_accounts records."})
  declare status: string;

  @ManyToOne("CoreLibrariesEntity", {nullable: false, onDelete: 'RESTRICT', cascade: false})
  @JoinColumn({"name":"library_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_ledger_accounts_library"})
  declare libraryRelation: unknown;

  @OneToMany("SuperadminAccountingFinancialLedgerEntryEntity", "accountRelation")
  declare ledgerEntries: unknown[];
}
