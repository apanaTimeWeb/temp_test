// RESPONSIBILITY: Conditional immutable platform billing evidence; no payment/refund/issuance authority.
import {Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn} from 'typeorm';
import {ImmutableBaseEntity} from '../../../../../core/entities/immutable-base.entity.js';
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
export class SuperadminBillingInvoicesPaymentReceiptEntity extends ImmutableBaseEntity {
  @Column({"name":"invoice_id","type":"uuid","nullable":false})
  declare invoiceId: string;

  @Column({"name":"library_id","type":"uuid","nullable":false})
  declare libraryId: string;

  @Column({"name":"currency","type":"char","nullable":false,"length":3})
  declare currency: string;

  @Column({"name":"journal_id","type":"uuid","nullable":false})
  declare journalId: string;

  @Column({"name":"amount_minor","type":"bigint","nullable":false})
  declare amountMinor: string;

  @Column({"name":"occurred_at","type":"timestamptz","nullable":false})
  declare occurredAt: Date;

  @Column({"name":"evidence_digest","type":"char","nullable":false,"length":64})
  declare evidenceDigest: string;

  @Column({"name":"provider_key","type":"text","nullable":false})
  declare providerKey: string;

  @Column({"name":"provider_account_ref","type":"text","nullable":false})
  declare providerAccountRef: string;

  @Column({"name":"provider_reference","type":"text","nullable":false})
  declare providerReference: string;

  @Column({"name":"payment_method","type":"text","nullable":false})
  declare paymentMethod: string;

  @Column({"name":"fee_minor","type":"bigint","nullable":false})
  declare feeMinor: string;

  @Column({"name":"net_amount_minor","type":"bigint","nullable":false})
  declare netAmountMinor: string;

  @ManyToOne("SuperadminBillingInvoicesInvoiceEntity", {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn([{"name":"invoice_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_billing_payment_receipts_invoice_scope"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_superadmin_billing_payment_receipts_invoice_scope"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_superadmin_billing_payment_receipts_invoice_scope"}])
  declare invoiceRelation: unknown;

  @ManyToOne("SuperadminAccountingFinancialLedgerJournalEntity", {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn([{"name":"journal_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_billing_payment_receipts_journal_scope"},{"name":"library_id","referencedColumnName":"gymId","foreignKeyConstraintName":"FK_superadmin_billing_payment_receipts_journal_scope"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_superadmin_billing_payment_receipts_journal_scope"}])
  declare journalRelation: unknown;
}
