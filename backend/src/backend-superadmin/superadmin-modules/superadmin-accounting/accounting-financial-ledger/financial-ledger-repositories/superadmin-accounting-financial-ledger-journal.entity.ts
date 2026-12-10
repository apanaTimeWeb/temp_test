// RESPONSIBILITY: Sole owner of platform SaaS journal; separate from operational TENANT_DB ledger.
// FLOW: repositories -> SuperadminAccountingFinancialLedgerJournalEntity -> table superadmin_accounting_ledger_journals

import {Entity, Column, Check, Unique, Index, ManyToOne, OneToMany, JoinColumn} from 'typeorm';

import {ImmutableBaseEntity} from '@/core/entities/immutable-base.entity.js';

/**
 * Sole owner of platform SaaS journal; separate from operational TENANT_DB ledger.
 * Maps persistence table `superadmin_accounting_ledger_journals`.
 */
@Entity("superadmin_accounting_ledger_journals")
@Check("CHK_superadmin_accounting_ledger_journals_ref", "length(btrim(journal_reference)) BETWEEN 1 AND 128")
@Check("CHK_superadmin_accounting_ledger_journals_currency", "currency ~ '^[A-Z]{3}$'")
@Check("CHK_superadmin_accounting_ledger_journals_source", "source_type ~ '^[A-Z][A-Z0-9_]{0,63}$'")
@Check("CHK_superadmin_accounting_ledger_journals_reversal", "reversal_of_id IS NULL OR reversal_of_id <> id")
@Unique("UQ_superadmin_accounting_ledger_journals_id_scope", ["id","libraryId","currency"])
@Unique("UQ_superadmin_accounting_ledger_journals_source", ["libraryId","sourceType","sourceId"])
@Unique("UQ_superadmin_accounting_ledger_journals_reference", ["libraryId","journalReference"])
@Unique("UQ_superadmin_accounting_ledger_journals_reversal", ["reversalOfId"])
@Index("IDX_superadmin_accounting_ledger_journals_gym_occurred", ["libraryId","occurredAt"])
export class SuperadminAccountingFinancialLedgerJournalEntity extends ImmutableBaseEntity {
  @Column({ ...{"name":"library_id","type":"uuid","nullable":false} ,comment:"Persisted libraryId value for superadmin_accounting_ledger_journals records."})
  declare libraryId: string;

  @Column({ ...{"name":"journal_reference","type":"text","nullable":false} ,comment:"Persisted journalReference value for superadmin_accounting_ledger_journals records."})
  declare journalReference: string;

  @Column({ ...{"name":"currency","type":"char","nullable":false,"length":3} ,comment:"Persisted currency value for superadmin_accounting_ledger_journals records."})
  declare currency: string;

  @Column({ ...{"name":"occurred_at","type":"timestamptz","nullable":false} ,comment:"Persisted occurredAt value for superadmin_accounting_ledger_journals records."})
  declare occurredAt: Date;

  @Column({ ...{"name":"source_type","type":"text","nullable":false} ,comment:"Persisted sourceType value for superadmin_accounting_ledger_journals records."})
  declare sourceType: string;

  @Column({ ...{"name":"source_id","type":"uuid","nullable":false} ,comment:"Persisted sourceId value for superadmin_accounting_ledger_journals records."})
  declare sourceId: string;

  @Column({ ...{"name":"reversal_of_id","type":"uuid","nullable":true} ,comment:"Persisted reversalOfId value for superadmin_accounting_ledger_journals records."})
  declare reversalOfId: string | null;

  @Column({ ...{"name":"posting_txid","type":"bigint","nullable":false}, default: () => "txid_current()" ,comment:"Persisted postingTxid value for superadmin_accounting_ledger_journals records."})
  declare postingTxid: string;

  @ManyToOne("CoreLibrariesEntity", {nullable: false, onDelete: 'RESTRICT', cascade: false})
  @JoinColumn({"name":"library_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_ledger_journals_library"})
  declare libraryRelation: unknown;

  @ManyToOne("SuperadminAccountingFinancialLedgerJournalEntity", {nullable: true, onDelete: 'RESTRICT', cascade: false})
  @JoinColumn([{"name":"reversal_of_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_ledger_journals_reversal_scope"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_sa_ledger_journals_reversal_scope"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_sa_ledger_journals_reversal_scope"}])
  declare reversalRelation: unknown;

  @OneToMany("SuperadminAccountingFinancialLedgerEntryEntity", "journalRelation")
  declare ledgerEntries: unknown[];

  @OneToMany("SuperadminAccountingFinancialLedgerJournalEntity", "reversalRelation")
  declare reversalJournals: unknown[];
}
