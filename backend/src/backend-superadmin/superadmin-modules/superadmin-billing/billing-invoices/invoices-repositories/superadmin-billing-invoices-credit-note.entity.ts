// RESPONSIBILITY: Conditional immutable platform billing evidence; no payment/refund/issuance authority.
// FLOW: repositories -> SuperadminBillingInvoicesCreditNoteEntity -> table superadmin_billing_credit_notes

import {Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn} from 'typeorm';

import {ImmutableBaseEntity} from '@/core/entities/immutable-base.entity.js';

/**
 * Conditional immutable platform billing evidence; no payment/refund/issuance authority.
 * Maps persistence table `superadmin_billing_credit_notes`.
 */
@Entity("superadmin_billing_credit_notes")
@Check("CHK_superadmin_billing_credit_notes_currency", "currency ~ '^[A-Z]{3}$'")
@Check("CHK_superadmin_billing_credit_notes_amount", "amount_minor > 0")
@Check("CHK_superadmin_billing_credit_notes_digest", "evidence_digest ~ '^[0-9a-f]{64}$'")
@Check("CHK_superadmin_billing_credit_notes_number", "length(btrim(credit_note_number)) BETWEEN 1 AND 128")
@Check("CHK_superadmin_billing_credit_notes_reason", "length(btrim(reason)) BETWEEN 1 AND 500")
@Check("CHK_superadmin_billing_credit_notes_reversal", "journal_id <> original_journal_id")
@Unique("UQ_superadmin_billing_credit_notes_number", ["creditNoteNumber"])
@Unique("UQ_superadmin_billing_credit_notes_invoice", ["invoiceId"])
@Unique("UQ_superadmin_billing_credit_notes_journal", ["journalId"])
@Unique("UQ_superadmin_billing_credit_notes_original_journal", ["originalJournalId"])
@Index("IDX_superadmin_billing_credit_notes_invoice_scope", ["invoiceId","libraryId","currency"])
@Index("IDX_superadmin_billing_credit_notes_library_time", ["libraryId","occurredAt"])
export class SuperadminBillingInvoicesCreditNoteEntity extends ImmutableBaseEntity {
  @Column({"name":"invoice_id","type":"uuid","nullable":false,"comment":"Persisted invoice id value for superadmin_billing_credit_notes records."})
  declare invoiceId: string;

  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Persisted library id value for superadmin_billing_credit_notes records."})
  declare libraryId: string;

  @Column({"name":"currency","type":"char","nullable":false,"length":3,"comment":"Persisted currency value for superadmin_billing_credit_notes records."})
  declare currency: string;

  @Column({"name":"journal_id","type":"uuid","nullable":false,"comment":"Persisted journal id value for superadmin_billing_credit_notes records."})
  declare journalId: string;

  @Column({"name":"amount_minor","type":"bigint","nullable":false,"comment":"Persisted amount minor value for superadmin_billing_credit_notes records."})
  declare amountMinor: string;

  @Column({"name":"occurred_at","type":"timestamptz","nullable":false,"comment":"Persisted occurred at value for superadmin_billing_credit_notes records."})
  declare occurredAt: Date;

  @Column({"name":"evidence_digest","type":"char","nullable":false,"length":64,"comment":"Persisted evidence digest value for superadmin_billing_credit_notes records."})
  declare evidenceDigest: string;

  @Column({"name":"credit_note_number","type":"text","nullable":false,"comment":"Persisted credit note number value for superadmin_billing_credit_notes records."})
  declare creditNoteNumber: string;

  @Column({"name":"reason","type":"text","nullable":false,"comment":"Persisted reason value for superadmin_billing_credit_notes records."})
  declare reason: string;

  @Column({"name":"original_journal_id","type":"uuid","nullable":false,"comment":"Persisted original journal id value for superadmin_billing_credit_notes records."})
  declare originalJournalId: string;

  @ManyToOne("SuperadminBillingInvoicesInvoiceEntity", {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn([{"name":"invoice_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_billing_credit_notes_invoice_scope"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_superadmin_billing_credit_notes_invoice_scope"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_superadmin_billing_credit_notes_invoice_scope"}])
  declare invoiceRelation: unknown;

  @ManyToOne("SuperadminAccountingFinancialLedgerJournalEntity", {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn([{"name":"journal_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_billing_credit_notes_journal_scope"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_superadmin_billing_credit_notes_journal_scope"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_superadmin_billing_credit_notes_journal_scope"}])
  declare journalRelation: unknown;

  @ManyToOne("SuperadminAccountingFinancialLedgerJournalEntity", {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn([{"name":"original_journal_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_billing_credit_notes_original_journal"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_superadmin_billing_credit_notes_original_journal"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_superadmin_billing_credit_notes_original_journal"}])
  declare originalJournalRelation: unknown;
}
