// RESPONSIBILITY: Owner-local MASTER_DB draft invoice persistence; no issuance/payment authority.
import { Entity, Column, Check, Index, Unique, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';

/**
 * Owner-local MASTER_DB draft invoice persistence; no issuance/payment authority.
 * Maps persistence table `superadmin_billing_invoices`.
 */
@Entity("superadmin_billing_invoices")
@Check("CHK_superadmin_billing_invoices_draft", "invoice_number IS NULL AND issued_at IS NULL AND payment_status IS NULL")
@Check("CHK_superadmin_billing_invoices_currency", "currency ~ '^[A-Z]{3}$'")
@Check("CHK_superadmin_billing_invoices_amounts", "subtotal_minor >= 0 AND discount_minor >= 0 AND discount_minor <= subtotal_minor AND tax_minor >= 0 AND amount_minor >= 0 AND amount_minor::numeric = subtotal_minor::numeric - discount_minor::numeric + tax_minor::numeric")
@Check("CHK_superadmin_billing_invoices_tax", "(cgst_minor IS NULL AND sgst_minor IS NULL AND igst_minor IS NULL) OR (cgst_minor IS NOT NULL AND sgst_minor IS NOT NULL AND igst_minor IS NULL AND cgst_minor >= 0 AND sgst_minor >= 0 AND cgst_minor::numeric + sgst_minor::numeric = tax_minor::numeric) OR (cgst_minor IS NULL AND sgst_minor IS NULL AND igst_minor IS NOT NULL AND igst_minor >= 0 AND igst_minor = tax_minor)")
@Check("CHK_superadmin_billing_invoices_revision", "revision >= 0")
@Check("CHK_sa_invoices_billing_cycle", "billing_cycle IS NULL OR billing_cycle IN ('MONTHLY','HALF_YEARLY','YEARLY')")
@Unique("UQ_superadmin_billing_invoices_id_library_id_currency", ["id","libraryId","currency"])
@Index("IDX_superadmin_billing_invoices_library_created", ["libraryId","createdAt"])
@Index("IDX_superadmin_billing_invoices_subscription_library", ["subscriptionId","libraryId"])
@Index("IDX_sa_invoices_due_date_active", ["dueDate"], { where: "deleted_at IS NULL" })
@Index("IDX_sa_invoices_library_created_active", ["libraryId","createdAt"], { where: "deleted_at IS NULL" })
export class SuperadminBillingInvoicesInvoiceEntity extends BaseMasterEntity {
  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Persisted library id value for superadmin_billing_invoices records."})
  declare libraryId: string;

  @Column({"name":"subscription_id","type":"uuid","nullable":true,"comment":"Persisted subscription id value for superadmin_billing_invoices records."})
  declare subscriptionId: string | null;

  @Column({"name":"invoice_number","type":"text","nullable":true,"comment":"Persisted invoice number value for superadmin_billing_invoices records."})
  declare invoiceNumber: string | null;

  @Column({"name":"currency","type":"char","nullable":false,"length":3,"comment":"Persisted currency value for superadmin_billing_invoices records."})
  declare currency: string;

  @Column({"name":"amount_minor","type":"bigint","nullable":false,"comment":"Persisted amount minor value for superadmin_billing_invoices records."})
  declare amountMinor: string;

  @Column({"name":"payment_status","type":"text","nullable":true,"comment":"Persisted payment status value for superadmin_billing_invoices records."})
  declare paymentStatus: string | null;

  @Column({"name":"issued_at","type":"timestamptz","nullable":true,"comment":"Persisted issued at value for superadmin_billing_invoices records."})
  declare issuedAt: Date | null;

  @Column({"name":"due_date","type":"date","nullable":true,"comment":"Persisted due date value for superadmin_billing_invoices records."})
  declare dueDate: string | null;

  @Column({"name":"billing_cycle","type":"text","nullable":true,"comment":"Persisted billing cycle context (MONTHLY, HALF_YEARLY, YEARLY) for superadmin_billing_invoices records."})
  declare billingCycle: string | null;

  @Column({"name":"subtotal_minor","type":"bigint","nullable":false,"comment":"Persisted subtotal minor value for superadmin_billing_invoices records."})
  declare subtotalMinor: string;

  @Column({"name":"discount_minor","type":"bigint","nullable":false,"comment":"Persisted discount minor value for superadmin_billing_invoices records."})
  declare discountMinor: string;

  @Column({"name":"tax_minor","type":"bigint","nullable":false,"comment":"Persisted tax minor value for superadmin_billing_invoices records."})
  declare taxMinor: string;

  @Column({"name":"cgst_minor","type":"bigint","nullable":true,"comment":"Persisted cgst minor value for superadmin_billing_invoices records."})
  declare cgstMinor: string | null;

  @Column({"name":"sgst_minor","type":"bigint","nullable":true,"comment":"Persisted sgst minor value for superadmin_billing_invoices records."})
  declare sgstMinor: string | null;

  @Column({"name":"igst_minor","type":"bigint","nullable":true,"comment":"Persisted igst minor value for superadmin_billing_invoices records."})
  declare igstMinor: string | null;

  @Column({"name":"billing_name","type":"text","nullable":true,"comment":"Persisted billing name value for superadmin_billing_invoices records."})
  declare billingName: string | null;

  @Column({"name":"billing_address","type":"text","nullable":true,"comment":"Persisted billing address value for superadmin_billing_invoices records."})
  declare billingAddress: string | null;

  @Column({"name":"tax_registration_number","type":"text","nullable":true,"comment":"Persisted tax registration number value for superadmin_billing_invoices records."})
  declare taxRegistrationNumber: string | null;

  @Column({"name":"contact_email","type":"text","nullable":true,"comment":"Persisted contact email value for superadmin_billing_invoices records."})
  declare contactEmail: string | null;

  @Column({"name":"contact_phone","type":"text","nullable":true,"comment":"Persisted contact phone value for superadmin_billing_invoices records."})
  declare contactPhone: string | null;

  @Column({"name":"revision","type":"integer","nullable":false,"comment":"Persisted revision value for superadmin_billing_invoices records."})
  declare revision: number;

  @ManyToOne("CoreLibrariesEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({"name":"library_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_billing_invoices_libraries_library_id"})
  declare libraryRelation: unknown;

  @ManyToOne("SuperadminSubscriptionsOverviewSubscriptionEntity", { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn([{"name":"subscription_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_billing_invoices_subscription_library"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_superadmin_billing_invoices_subscription_library"}])
  declare subscriptionRelation: unknown;

  @OneToMany("SuperadminBillingInvoicesInvoiceLineItemEntity", "invoiceRelation")
  declare lineItems: unknown[];

  @OneToMany("SuperadminBillingInvoicesPaymentReceiptEntity", "invoiceRelation")
  declare paymentReceipts: unknown[];

  @OneToMany("SuperadminBillingInvoicesCreditNoteEntity", "invoiceRelation")
  declare creditNotes: unknown[];
}
