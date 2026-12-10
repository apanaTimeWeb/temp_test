// RESPONSIBILITY: Owner-local MASTER_DB draft invoice persistence; no issuance/payment authority.
// FLOW: SuperadminBillingInvoicesInvoiceMapper | SuperadminBillingInvoicesReadRepository -> SuperadminBillingInvoicesInvoiceLineItemEntity -> table superadmin_billing_invoice_items

import { Entity, Column, Check, Index, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Owner-local MASTER_DB draft invoice persistence; no issuance/payment authority.
 * Maps persistence table `superadmin_billing_invoice_items`.
 */
@Entity("superadmin_billing_invoice_items")
@Check("CHK_superadmin_billing_invoice_items_description", "length(btrim(description)) BETWEEN 1 AND 500")
@Check("CHK_superadmin_billing_invoice_items_currency", "currency ~ '^[A-Z]{3}$'")
@Check("CHK_superadmin_billing_invoice_items_amount", "quantity > 0 AND unit_rate_minor >= 0 AND line_amount_minor >= 0 AND quantity * unit_rate_minor::numeric = line_amount_minor::numeric")
@Index("IDX_superadmin_billing_invoice_items_invoice_scope", ["invoiceId","libraryId","currency"])
@Index("IDX_superadmin_billing_invoice_items_library_id", ["libraryId"])
export class SuperadminBillingInvoicesInvoiceLineItemEntity extends BaseMasterEntity {
  @Column({"name":"invoice_id","type":"uuid","nullable":false,"comment":"Persisted invoice id value for superadmin_billing_invoice_items records."})
  declare invoiceId: string;

  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Persisted library id value for superadmin_billing_invoice_items records."})
  declare libraryId: string;

  @Column({"name":"description","type":"text","nullable":false,"comment":"Persisted description value for superadmin_billing_invoice_items records."})
  declare description: string;

  @Column({"name":"quantity","type":"numeric","nullable":false,"precision":18,"scale":4,"comment":"Persisted quantity value for superadmin_billing_invoice_items records."})
  declare quantity: string;

  @Column({"name":"unit_rate_minor","type":"bigint","nullable":false,"comment":"Persisted unit rate minor value for superadmin_billing_invoice_items records."})
  declare unitRateMinor: string;

  @Column({"name":"line_amount_minor","type":"bigint","nullable":false,"comment":"Persisted line amount minor value for superadmin_billing_invoice_items records."})
  declare lineAmountMinor: string;

  @Column({"name":"sac_code","type":"text","nullable":true,"comment":"Persisted sac code value for superadmin_billing_invoice_items records."})
  declare sacCode: string | null;

  @Column({"name":"currency","type":"char","nullable":false,"length":3,"comment":"Persisted currency value for superadmin_billing_invoice_items records."})
  declare currency: string;

  @ManyToOne("SuperadminBillingInvoicesInvoiceEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn([{"name":"invoice_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_invoice_items_invoice_library_currency"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_superadmin_invoice_items_invoice_library_currency"},{"name":"currency","referencedColumnName":"currency","foreignKeyConstraintName":"FK_superadmin_invoice_items_invoice_library_currency"}])
  declare invoiceRelation: unknown;
}
