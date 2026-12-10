// RESPONSIBILITY: Sole owner of platform SaaS entry; separate from operational TENANT_DB ledger.
// FLOW: repositories -> SuperadminAccountingFinancialLedgerEntryEntity -> table superadmin_accounting_ledger_entries

import {Entity, Column, Check, Index, ManyToOne, JoinColumn} from 'typeorm';

import {ImmutableBaseEntity} from '@/core/entities/immutable-base.entity.js';

/**
 * Sole owner of platform SaaS entry; separate from operational TENANT_DB ledger.
 * Maps persistence table `superadmin_accounting_ledger_entries`.
 */
@Entity("superadmin_accounting_ledger_entries")
@Check("CHK_superadmin_accounting_ledger_entries_direction", "direction IN ('DEBIT','CREDIT')")
@Check("CHK_superadmin_accounting_ledger_entries_amount", "amount_minor_units > 0")
@Check("CHK_superadmin_accounting_ledger_entries_currency", "currency ~ '^[A-Z]{3}$'")
@Index("IDX_superadmin_accounting_ledger_entries_journal_scope", ["journalId","libraryId","currency"])
@Index("IDX_superadmin_accounting_ledger_entries_account_scope", ["accountId","libraryId","currency"])
@Index("IDX_sa_ledger_entries_gym_created", ["libraryId","createdAt"])
export class SuperadminAccountingFinancialLedgerEntryEntity extends ImmutableBaseEntity {
  @Column({ ...{"name":"library_id","type":"uuid","nullable":false} ,comment:"Persisted libraryId value for superadmin_accounting_ledger_entries records."})
  declare libraryId: string;

  @Column({ ...{"name":"journal_id","type":"uuid","nullable":false} ,comment:"Persisted journalId value for superadmin_accounting_ledger_entries records."})
  declare journalId: string;

  @Column({ ...{"name":"account_id","type":"uuid","nullable":false} ,comment:"Persisted accountId value for superadmin_accounting_ledger_entries records."})
  declare accountId: string;

  @Column({ ...{"name":"direction","type":"text","nullable":false} ,comment:"Persisted direction value for superadmin_accounting_ledger_entries records."})
  declare direction: string;

  @Column({ ...{"name":"amount_minor_units","type":"bigint","nullable":false} ,comment:"Persisted amountMinorUnits value for superadmin_accounting_ledger_entries records."})
  declare amountMinorUnits: string;

  @Column({ ...{"name":"currency","type":"char","nullable":false,"length":3} ,comment:"Persisted currency value for superadmin_accounting_ledger_entries records."})
  declare currency: string;

  @ManyToOne("SuperadminAccountingFinancialLedgerJournalEntity", {nullable: false, onDelete: 'RESTRICT', cascade: false})
  @JoinColumn([{"name":"journal_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_ledger_entries_journal_scope"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_sa_ledger_entries_journal_scope"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_sa_ledger_entries_journal_scope"}])
  declare journalRelation: unknown;

  @ManyToOne("SuperadminAccountingFinancialLedgerAccountEntity", {nullable: false, onDelete: 'RESTRICT', cascade: false})
  @JoinColumn([{"name":"account_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_ledger_entries_account_scope"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_sa_ledger_entries_account_scope"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_sa_ledger_entries_account_scope"}])
  declare accountRelation: unknown;
}
