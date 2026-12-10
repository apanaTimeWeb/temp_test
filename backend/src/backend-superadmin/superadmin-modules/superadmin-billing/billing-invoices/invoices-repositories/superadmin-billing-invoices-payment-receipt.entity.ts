// RESPONSIBILITY: Conditional immutable platform billing evidence; no payment/refund/issuance authority.
// FLOW: repositories -> SuperadminBillingInvoicesPaymentReceiptEntity -> table superadmin_billing_payment_receipts

import {Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn} from 'typeorm';

import {ImmutableBaseEntity} from '@/core/entities/immutable-base.entity.js';

/**
 * Conditional immutable platform billing evidence; no payment/refund/issuance authority.
 * Maps persistence table `superadmin_billing_payment_receipts`.
 */
@Entity("superadmin_billing_payment_receipts")
@Check("CHK_superadmin_billing_payment_receipts_currency", "currency ~ '^[A-Z]{3}$'")
@Check("CHK_superadmin_billing_payment_receipts_amount", "amount_minor > 0")
@Check("CHK_superadmin_billing_payment_receipts_digest", "evidence_digest ~ '^[0-9a-f]{64}$'")
@Check("CHK_superadmin_billing_payment_receipts_provider", "provider_key ~ '^[A-Z][A-Z0-9_]{0,63}$'")
@Check("CHK_superadmin_billing_payment_receipts_reference", "length(btrim(provider_reference)) BETWEEN 1 AND 256 AND length(btrim(provider_account_ref)) BETWEEN 1 AND 256")
@Check("CHK_superadmin_billing_payment_receipts_method", "length(btrim(payment_method)) BETWEEN 1 AND 64")
@Check("CHK_superadmin_billing_payment_receipts_fee", "fee_minor >= 0 AND fee_minor <= amount_minor AND net_amount_minor::numeric = amount_minor::numeric - fee_minor::numeric")
@Unique("UQ_superadmin_billing_payment_receipts_provider_ref", ["providerKey","providerAccountRef","providerReference"])
@Unique("UQ_superadmin_billing_payment_receipts_journal", ["journalId"])
@Index("IDX_superadmin_billing_payment_receipts_invoice_scope", ["invoiceId","libraryId","currency"])
@Index("IDX_superadmin_billing_payment_receipts_library_time", ["libraryId","occurredAt"])
@Index("IDX_sa_billing_receipts_provider_time", ["providerKey","occurredAt"])
export class SuperadminBillingInvoicesPaymentReceiptEntity extends ImmutableBaseEntity {
  @Column({"name":"invoice_id","type":"uuid","nullable":false,"comment":"Persisted invoice id value for superadmin_billing_payment_receipts records."})
  declare invoiceId: string;

  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Persisted library id value for superadmin_billing_payment_receipts records."})
  declare libraryId: string;

  @Column({"name":"currency","type":"char","nullable":false,"length":3,"comment":"Persisted currency value for superadmin_billing_payment_receipts records."})
  declare currency: string;

  @Column({"name":"journal_id","type":"uuid","nullable":false,"comment":"Persisted journal id value for superadmin_billing_payment_receipts records."})
  declare journalId: string;

  @Column({"name":"amount_minor","type":"bigint","nullable":false,"comment":"Persisted amount minor value for superadmin_billing_payment_receipts records."})
  declare amountMinor: string;

  @Column({"name":"occurred_at","type":"timestamptz","nullable":false,"comment":"Persisted occurred at value for superadmin_billing_payment_receipts records."})
  declare occurredAt: Date;

  @Column({"name":"evidence_digest","type":"char","nullable":false,"length":64,"comment":"Persisted evidence digest value for superadmin_billing_payment_receipts records."})
  declare evidenceDigest: string;

  @Column({"name":"provider_key","type":"text","nullable":false,"comment":"Persisted provider key value for superadmin_billing_payment_receipts records."})
  declare providerKey: string;

  @Column({"name":"provider_account_ref","type":"text","nullable":false,"comment":"Persisted provider account ref value for superadmin_billing_payment_receipts records."})
  declare providerAccountRef: string;

  @Column({"name":"provider_reference","type":"text","nullable":false,"comment":"Persisted provider reference value for superadmin_billing_payment_receipts records."})
  declare providerReference: string;

  @Column({"name":"payment_method","type":"text","nullable":false,"comment":"Persisted payment method value for superadmin_billing_payment_receipts records."})
  declare paymentMethod: string;

  @Column({"name":"fee_minor","type":"bigint","nullable":false,"comment":"Persisted fee minor value for superadmin_billing_payment_receipts records."})
  declare feeMinor: string;

  @Column({"name":"net_amount_minor","type":"bigint","nullable":false,"comment":"Persisted net amount minor value for superadmin_billing_payment_receipts records."})
  declare netAmountMinor: string;

  @ManyToOne("SuperadminBillingInvoicesInvoiceEntity", {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn([{"name":"invoice_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_billing_payment_receipts_invoice_scope"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_superadmin_billing_payment_receipts_invoice_scope"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_superadmin_billing_payment_receipts_invoice_scope"}])
  declare invoiceRelation: unknown;

  @ManyToOne("SuperadminAccountingFinancialLedgerJournalEntity", {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn([{"name":"journal_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_billing_payment_receipts_journal_scope"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_superadmin_billing_payment_receipts_journal_scope"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_superadmin_billing_payment_receipts_journal_scope"}])
  declare journalRelation: unknown;
}
