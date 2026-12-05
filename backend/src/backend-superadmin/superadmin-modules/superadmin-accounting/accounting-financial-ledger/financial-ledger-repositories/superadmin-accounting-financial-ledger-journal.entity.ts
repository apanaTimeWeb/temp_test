// RESPONSIBILITY: Sole owner of platform SaaS journal; separate from operational TENANT_DB ledger.
import {Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn} from 'typeorm';
import {ImmutableBaseEntity} from '../../../../../core/entities/immutable-base.entity.js';

@Entity("superadmin_accounting_ledger_journals")
@Check("CHK_superadmin_accounting_ledger_journals_ref", "length(btrim(journal_reference)) BETWEEN 1 AND 128")
@Check("CHK_superadmin_accounting_ledger_journals_currency", "currency ~ '^[A-Z]{3}$'")
@Check("CHK_superadmin_accounting_ledger_journals_source", "source_type ~ '^[A-Z][A-Z0-9_]{0,63}$'")
@Check("CHK_superadmin_accounting_ledger_journals_reversal", "reversal_of_id IS NULL OR reversal_of_id <> id")
@Unique("UQ_superadmin_accounting_ledger_journals_id_scope", ["id","gymId","currency"])
@Unique("UQ_superadmin_accounting_ledger_journals_source", ["gymId","sourceType","sourceId"])
@Unique("UQ_superadmin_accounting_ledger_journals_reference", ["gymId","journalReference"])
@Unique("UQ_superadmin_accounting_ledger_journals_reversal", ["reversalOfId"])
@Index("IDX_superadmin_accounting_ledger_journals_gym_occurred", ["gymId","occurredAt"])
export class SuperadminAccountingFinancialLedgerJournalEntity extends ImmutableBaseEntity {
  @Column({ ...{"name":"gym_id","type":"uuid","nullable":false} })
  declare gymId: string;

  @Column({ ...{"name":"journal_reference","type":"text","nullable":false} })
  declare journalReference: string;

  @Column({ ...{"name":"currency","type":"char","nullable":false,"length":3} })
  declare currency: string;

  @Column({ ...{"name":"occurred_at","type":"timestamptz","nullable":false} })
  declare occurredAt: Date;

  @Column({ ...{"name":"source_type","type":"text","nullable":false} })
  declare sourceType: string;

  @Column({ ...{"name":"source_id","type":"uuid","nullable":false} })
  declare sourceId: string;

  @Column({ ...{"name":"reversal_of_id","type":"uuid","nullable":true} })
  declare reversalOfId: string | null;

  @Column({ ...{"name":"posting_txid","type":"bigint","nullable":false}, default: () => "txid_current()" })
  declare postingTxid: string;

  @ManyToOne("CoreLibrariesEntity", {nullable: false, onDelete: 'RESTRICT', cascade: false})
  @JoinColumn({"name":"gym_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_ledger_journals_library"})
  declare libraryRelation: unknown;

  @ManyToOne("SuperadminAccountingFinancialLedgerJournalEntity", {nullable: true, onDelete: 'RESTRICT', cascade: false})
  @JoinColumn([{"name":"reversal_of_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_ledger_journals_reversal_scope"},{"name":"gym_id","referencedColumnName":"gymId","foreignKeyConstraintName":"FK_sa_ledger_journals_reversal_scope"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_sa_ledger_journals_reversal_scope"}])
  declare reversalRelation: unknown;
}
