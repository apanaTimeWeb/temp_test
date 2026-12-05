// RESPONSIBILITY: Owner-local MASTER_DB draft invoice persistence; no issuance/payment authority.
import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';

@Entity("superadmin_billing_invoices")
@Check("CHK_superadmin_billing_invoices_draft", "invoice_number IS NULL AND issued_at IS NULL AND payment_status IS NULL")
@Check("CHK_superadmin_billing_invoices_currency", "currency ~ '^[A-Z]{3}$'")
@Check("CHK_superadmin_billing_invoices_amounts", "subtotal_minor >= 0 AND discount_minor >= 0 AND discount_minor <= subtotal_minor AND tax_minor >= 0 AND amount_minor >= 0 AND amount_minor::numeric = subtotal_minor::numeric - discount_minor::numeric + tax_minor::numeric")
@Check("CHK_superadmin_billing_invoices_tax", "(cgst_minor IS NULL AND sgst_minor IS NULL AND igst_minor IS NULL) OR (cgst_minor IS NOT NULL AND sgst_minor IS NOT NULL AND igst_minor IS NULL AND cgst_minor >= 0 AND sgst_minor >= 0 AND cgst_minor::numeric + sgst_minor::numeric = tax_minor::numeric) OR (cgst_minor IS NULL AND sgst_minor IS NULL AND igst_minor IS NOT NULL AND igst_minor >= 0 AND igst_minor = tax_minor)")
@Check("CHK_superadmin_billing_invoices_revision", "revision >= 0")
@Unique("UQ_superadmin_billing_invoices_id_library_id_currency", ["id","libraryId","currency"])
@Index("IDX_superadmin_billing_invoices_library_created", ["libraryId","createdAt"])
@Index("IDX_superadmin_billing_invoices_subscription_library", ["subscriptionId","libraryId"])
export class SuperadminBillingInvoicesInvoiceEntity extends BaseMasterEntity {
  @Column({"name":"library_id","type":"uuid","nullable":false})
  declare libraryId: string;

  @Column({"name":"subscription_id","type":"uuid","nullable":true})
  declare subscriptionId: string | null;

  @Column({"name":"invoice_number","type":"text","nullable":true})
  declare invoiceNumber: string | null;

  @Column({"name":"currency","type":"char","nullable":false,"length":3})
  declare currency: string;

  @Column({"name":"amount_minor","type":"bigint","nullable":false})
  declare amountMinor: string;

  @Column({"name":"payment_status","type":"text","nullable":true})
  declare paymentStatus: string | null;

  @Column({"name":"issued_at","type":"timestamptz","nullable":true})
  declare issuedAt: Date | null;

  @Column({"name":"due_date","type":"date","nullable":true})
  declare dueDate: string | null;

  @Column({"name":"subtotal_minor","type":"bigint","nullable":false})
  declare subtotalMinor: string;

  @Column({"name":"discount_minor","type":"bigint","nullable":false})
  declare discountMinor: string;

  @Column({"name":"tax_minor","type":"bigint","nullable":false})
  declare taxMinor: string;

  @Column({"name":"cgst_minor","type":"bigint","nullable":true})
  declare cgstMinor: string | null;

  @Column({"name":"sgst_minor","type":"bigint","nullable":true})
  declare sgstMinor: string | null;

  @Column({"name":"igst_minor","type":"bigint","nullable":true})
  declare igstMinor: string | null;

  @Column({"name":"billing_name","type":"text","nullable":true})
  declare billingName: string | null;

  @Column({"name":"billing_address","type":"text","nullable":true})
  declare billingAddress: string | null;

  @Column({"name":"tax_registration_number","type":"text","nullable":true})
  declare taxRegistrationNumber: string | null;

  @Column({"name":"contact_email","type":"text","nullable":true})
  declare contactEmail: string | null;

  @Column({"name":"contact_phone","type":"text","nullable":true})
  declare contactPhone: string | null;

  @Column({"name":"revision","type":"integer","nullable":false})
  declare revision: number;

  @ManyToOne("CoreLibrariesEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({"name":"library_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_billing_invoices_libraries_library_id"})
  declare libraryRelation: unknown;

  @ManyToOne("SuperadminSubscriptionsOverviewSubscriptionEntity", { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn([{"name":"subscription_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_billing_invoices_subscription_library"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_superadmin_billing_invoices_subscription_library"}])
  declare subscriptionRelation: unknown;
}
