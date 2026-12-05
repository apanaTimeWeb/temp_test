// RESPONSIBILITY: Sole owner of platform SaaS entry; separate from operational TENANT_DB ledger.
import {Entity, Column, Check, Index, ManyToOne, JoinColumn} from 'typeorm';
import {ImmutableBaseEntity} from '../../../../../core/entities/immutable-base.entity.js';

@Entity("superadmin_accounting_ledger_entries")
@Check("CHK_superadmin_accounting_ledger_entries_direction", "direction IN ('DEBIT','CREDIT')")
@Check("CHK_superadmin_accounting_ledger_entries_amount", "amount_minor_units > 0")
@Check("CHK_superadmin_accounting_ledger_entries_currency", "currency ~ '^[A-Z]{3}$'")
@Index("IDX_superadmin_accounting_ledger_entries_journal_scope", ["journalId","gymId","currency"])
@Index("IDX_superadmin_accounting_ledger_entries_account_scope", ["accountId","gymId","currency"])
export class SuperadminAccountingFinancialLedgerEntryEntity extends ImmutableBaseEntity {
  @Column({ ...{"name":"gym_id","type":"uuid","nullable":false} })
  declare gymId: string;

  @Column({ ...{"name":"journal_id","type":"uuid","nullable":false} })
  declare journalId: string;

  @Column({ ...{"name":"account_id","type":"uuid","nullable":false} })
  declare accountId: string;

  @Column({ ...{"name":"direction","type":"text","nullable":false} })
  declare direction: string;

  @Column({ ...{"name":"amount_minor_units","type":"bigint","nullable":false} })
  declare amountMinorUnits: string;

  @Column({ ...{"name":"currency","type":"char","nullable":false,"length":3} })
  declare currency: string;

  @ManyToOne("SuperadminAccountingFinancialLedgerJournalEntity", {nullable: false, onDelete: 'RESTRICT', cascade: false})
  @JoinColumn([{"name":"journal_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_ledger_entries_journal_scope"},{"name":"gym_id","referencedColumnName":"gymId","foreignKeyConstraintName":"FK_sa_ledger_entries_journal_scope"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_sa_ledger_entries_journal_scope"}])
  declare journalRelation: unknown;

  @ManyToOne("SuperadminAccountingFinancialLedgerAccountEntity", {nullable: false, onDelete: 'RESTRICT', cascade: false})
  @JoinColumn([{"name":"account_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_ledger_entries_account_scope"},{"name":"gym_id","referencedColumnName":"gymId","foreignKeyConstraintName":"FK_sa_ledger_entries_account_scope"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_sa_ledger_entries_account_scope"}])
  declare accountRelation: unknown;
}
