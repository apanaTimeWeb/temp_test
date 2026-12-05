// RESPONSIBILITY: Offline owner-local DDL integrity checks; not runtime verification.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const invoice=read('../../invoices-repositories/superadmin-billing-invoices-invoice.entity.ts');
const item=read('../../invoices-repositories/superadmin-billing-invoices-invoice-line-item.entity.ts');
const ddl=read('../../invoices-migrations/1796476400002-SuperadminBillingInvoices-CreateDraftInvoices.ts');
test('owner classes and restrictive draft constraints',()=>{
 assert.match(invoice,/export class SuperadminBillingInvoicesInvoiceEntity/);
 assert.match(item,/export class SuperadminBillingInvoicesInvoiceLineItemEntity/);
 for(const name of ['CHK_superadmin_billing_invoices_draft','FK_superadmin_billing_invoices_subscription_library','FK_superadmin_invoice_items_invoice_library_currency'])assert.ok(ddl.includes(name),name);
 assert.ok(invoice.includes('invoice_number IS NULL AND issued_at IS NULL AND payment_status IS NULL'));
 assert.ok(ddl.includes('ON DELETE RESTRICT'));
 assert.ok(ddl.includes('Refusing to drop nonempty superadmin_billing_invoice_items'));
 assert.ok(ddl.includes('Refusing to drop nonempty superadmin_billing_invoices'));
});
test('amounts use bigint and quantity uses exact numeric',()=>{
 assert.ok(invoice.includes('"name":"amount_minor","type":"bigint"'));
 assert.ok(item.includes('"name":"quantity","type":"numeric"'));
 assert.ok(item.includes('quantity * unit_rate_minor::numeric = line_amount_minor::numeric'));
});
