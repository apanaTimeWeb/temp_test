// RESPONSIBILITY: Idempotently generate pending GST tax invoices from active billable public.superadmin_saas_subscriptions using failure-policy grace days.
// FLOW: AutoGenerateService -> SuperadminBillingInvoicesAutoGenerateRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';
import { SUPERADMIN_BILLING_INVOICES_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-events.constants.js';
import { computeGstSplit, fromMinorPaise } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-read-model.domain.js';
import { SuperadminBillingInvoicesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import {
  DEFAULT_FAILURE_POLICY,
  INVOICE_INSERT_COLUMNS_SQL,
  INVOICE_INSERT_VALUES_SQL,
  buildInvoiceWriteParams,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.helpers.js';
import { writeAuditAndOutboxWithManager } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-tx.helpers.js';
import type { SuperadminBillingActorContext, SuperadminBillingInvoiceRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

interface BillableSubRow {
  readonly subscription_id: string;
  readonly library_id: string;
  readonly library_name: string | null;
  readonly legal_business_name: string | null;
  readonly address: string | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly postal_code: string | null;
  readonly gstin: string | null;
  readonly contact_email: string | null;
  readonly contact_phone: string | null;
  readonly plan_name: string | null;
  readonly billing_cycle: string;
  readonly recurring_amount_minor: string | null;
}

const mapCycle = (raw: string): 'Monthly' | 'Half-Yearly' | 'Annual' =>
  raw === 'YEARLY' ? 'Annual' : raw === 'HALF_YEARLY' ? 'Half-Yearly' : 'Monthly';

const formatCityStatePin = (r: BillableSubRow): string =>
  [r.city, r.state, r.postal_code].filter((x) => Boolean(x && x.trim())).join(', ');

const normalizeStateName = (val: string | null | undefined): string =>
  String(val ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

function resolveTaxType(platformState: string, tenantState: string | null | undefined): 'intra' | 'inter' {
  const p = normalizeStateName(platformState);
  const t = normalizeStateName(tenantState);
  return p && t && p !== t ? 'inter' : 'intra';
}

const computeDueDate = (graceDays: number): string =>
  new Date(Date.now() + Math.max(1, graceDays) * 86400000).toISOString().slice(0, 10);

@Injectable()
export class SuperadminBillingInvoicesAutoGenerateRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  async generateForMonthAsync(params: {
    billingMonth: string;
    dryRun: boolean;
    actor: SuperadminBillingActorContext;
  }): Promise<{
    readonly billingMonth: string;
    readonly dryRun: boolean;
    readonly createdCount: number;
    readonly skippedCount: number;
    readonly graceDaysApplied: number;
    readonly createdInvoiceNumbers: readonly string[];
  }> {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminBillingInvoicesInternalException(
        'PostgreSQL DataSource is required for auto-invoice generation',
      );
    }
    const ds = this.dataSource;
    const compactMonth = params.billingMonth.replace('-', '');

    try {
      const [policyRows, settingsRows, subRows] = await Promise.all([
        ds.query(`SELECT grace_days_before_suspension FROM public.superadmin_billing_failure_policies WHERE id = 'default' LIMIT 1`) as Promise<Array<{ grace_days_before_suspension?: number }>>,
        ds.query(`SELECT COALESCE(gst_tax_config->>'state', '') AS platform_state FROM public.superadmin_settings_general_records WHERE deleted_at IS NULL LIMIT 1`).catch(() => []) as Promise<Array<{ platform_state?: string }>>,
        ds.query(`
          SELECT s.id::text AS subscription_id, s.library_id::text AS library_id,
                 l.name AS library_name, l.legal_business_name, l.address, l.city, l.state, l.postal_code,
                 l.tax_registration_number AS gstin, l.contact_email, l.contact_phone,
                 p.name AS plan_name, s.billing_cycle, s.recurring_amount_minor::text AS recurring_amount_minor
          FROM public.superadmin_saas_subscriptions s
          INNER JOIN public.libraries l ON l.id = s.library_id AND l.deleted_at IS NULL
          LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
          WHERE s.deleted_at IS NULL
            AND (
              UPPER(s.status) IN ('PAST_DUE', 'GRACE_PERIOD')
              OR (UPPER(s.status) = 'ACTIVE' AND (s.expires_at IS NULL OR s.expires_at > NOW()))
            )
            AND COALESCE(s.recurring_amount_minor, 0) > 0
          ORDER BY s.updated_at DESC, s.id DESC
        `) as Promise<BillableSubRow[]>,
      ]);

      const graceDays = Number(policyRows[0]?.grace_days_before_suspension ?? DEFAULT_FAILURE_POLICY.graceDaysBeforeSuspension);
      const platformState = String(settingsRows[0]?.platform_state ?? '');
      const dueDate = computeDueDate(graceDays);
      const todayIso = new Date().toISOString().slice(0, 10);
      const createdInvoiceNumbers: string[] = [];
      let skippedCount = 0;

      await ds.transaction(async (manager) => {
        for (const sub of subRows) {
          const shortSub = sub.subscription_id.replace(/-/g, '').slice(0, 8).toUpperCase();
          const invoiceNumber = `INV-${compactMonth}-${shortSub}`;
          const existing = (await manager.query(
            `SELECT id FROM public.superadmin_billing_invoices_records WHERE invoice_number = $1 AND deleted_at IS NULL LIMIT 1`,
            [invoiceNumber],
          )) as Array<{ id?: string }>;
          if (existing.length > 0) {
            skippedCount += 1;
            continue;
          }

          const subtotal = fromMinorPaise(BigInt(sub.recurring_amount_minor ?? '0'));
          if (subtotal <= 0) { skippedCount += 1; continue; }

          const cycle = mapCycle(sub.billing_cycle);
          const taxType = resolveTaxType(platformState, sub.state);
          const tax = computeGstSplit({ subtotal, discount: 0, taxType });
          if (params.dryRun) {
            createdInvoiceNumbers.push(invoiceNumber);
            continue;
          }

          const record: SuperadminBillingInvoiceRecord = Object.freeze({
            id: randomUUID(), invoiceNumber, libraryId: sub.library_id,
            tenant: sub.library_name?.trim() || 'Library Account',
            legalName: sub.legal_business_name ?? undefined,
            billingAddress: sub.address ?? undefined,
            cityStatePin: formatCityStatePin(sub) || undefined,
            date: todayIso, dueDate, amount: tax.totalAmount, subtotal, discount: 0,
            cgst: tax.cgst, sgst: tax.sgst, igst: tax.igst, taxType,
            status: 'Pending', method: 'Direct Transfer', gateway: 'Direct Transfer',
            gst: (sub.gstin ?? '').trim(), phone: sub.contact_phone ?? undefined,
            email: sub.contact_email ?? undefined, planName: sub.plan_name ?? 'Platform Subscription',
            billingCycle: cycle, paidAmount: 0, balanceDue: tax.totalAmount,
            retryCount: 0, webhookVerified: false,
            items: [{ description: `${sub.plan_name ?? 'SaaS Plan'} (${cycle} — ${params.billingMonth})`, quantity: 1, rate: subtotal, amount: subtotal, sacCode: '998314' }],
            revision: 0, updatedAt: new Date().toISOString(),
          });

          const inserted = extractReturningRows<{ id?: string }>(await manager.query(
            `INSERT INTO public.superadmin_billing_invoices_records (${INVOICE_INSERT_COLUMNS_SQL}) VALUES (${INVOICE_INSERT_VALUES_SQL})
             ON CONFLICT (invoice_number) WHERE deleted_at IS NULL DO NOTHING
             RETURNING id`,
            buildInvoiceWriteParams(record),
          ));
          if (inserted.length === 0) {
            skippedCount += 1;
            continue;
          }
          await writeAuditAndOutboxWithManager(manager, {
            actorId: params.actor.actorId, actorRole: params.actor.roleId,
            operation: SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_AUTO_GENERATED,
            entityType: 'billing_invoice', resourceId: record.id,
            payload: { invoiceNumber, billingMonth: params.billingMonth, subscriptionId: sub.subscription_id, libraryId: sub.library_id, amount: tax.totalAmount, graceDays },
          });
          createdInvoiceNumbers.push(invoiceNumber);
        }
      });

      return { billingMonth: params.billingMonth, dryRun: params.dryRun, createdCount: createdInvoiceNumbers.length, skippedCount, graceDaysApplied: graceDays, createdInvoiceNumbers };
    } catch (error: unknown) {
      if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to auto-generate recurring billing invoices');
    }
  }
}
