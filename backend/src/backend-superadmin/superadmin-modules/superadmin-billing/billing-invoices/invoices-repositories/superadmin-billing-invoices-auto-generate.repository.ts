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

const mapCycle = (raw: string): 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Annual' => {
  const upper = String(raw ?? '').toUpperCase();
  if (upper === 'YEARLY') return 'Annual';
  if (upper === 'HALF_YEARLY') return 'Half-Yearly';
  if (upper === 'QUARTERLY') return 'Quarterly';
  return 'Monthly';
};

const formatCityStatePin = (r: BillableSubRow): string =>
  [r.city, r.state, r.postal_code].filter((x) => Boolean(x && x.trim())).join(', ');

const normalizeStateName = (val: string | null | undefined): string =>
  String(val ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

function resolveTaxType(platformState: string, tenantState: string | null | undefined): 'intra' | 'inter' {
  const p = normalizeStateName(platformState);
  const t = normalizeStateName(tenantState);
  return t && (!p || p !== t) ? 'inter' : 'intra';
}

const getCycleMonths = (raw: string): number => {
  const upper = String(raw ?? '').toUpperCase();
  if (upper === 'YEARLY') return 12;
  if (upper === 'HALF_YEARLY') return 6;
  if (upper === 'QUARTERLY') return 3;
  return 1;
};

const isMissingTableError = (err: unknown): boolean => {
  const obj = err && typeof err === 'object' ? (err as { code?: unknown; driverError?: { code?: unknown } }) : null;
  return (obj?.code ?? obj?.driverError?.code) === '42P01';
};

const parseOptionalRate = (raw: string | undefined): number | undefined => {
  if (raw === undefined || raw === null || String(raw).trim() === '') return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 50 ? n : undefined;
};

const computeDueDate = (baseIsoDate: string, graceDays: number): string =>
  new Date(Date.parse(`${baseIsoDate}T00:00:00.000Z`) + Math.max(1, graceDays) * 86400000).toISOString().slice(0, 10);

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
    const [yrStr, moStr] = params.billingMonth.split('-');
    const targetYear = Number(yrStr);
    const targetMonthIdx = Number(moStr) - 1;
    const todayIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    const refDateIso = todayIso.slice(0, 7) === params.billingMonth ? todayIso : `${params.billingMonth}-01`;
    const monthEndIso = new Date(Date.UTC(targetYear, targetMonthIdx + 1, 0, 23, 59, 59, 999)).toISOString();

    try {
      const policyRows = (await ds.query(
        `SELECT grace_days_before_suspension FROM public.superadmin_billing_failure_policies WHERE id = 'default' LIMIT 1`,
      )) as Array<{ grace_days_before_suspension?: number }>;
      let settingsRows: Array<{ platform_state?: string; cgst_rate?: string; sgst_rate?: string; igst_rate?: string }> = [];
      try {
        settingsRows = (await ds.query(
          `SELECT COALESCE(gst_tax_config->>'state', '') AS platform_state,
                  gst_tax_config->>'cgstRate' AS cgst_rate,
                  gst_tax_config->>'sgstRate' AS sgst_rate,
                  gst_tax_config->>'igstRate' AS igst_rate
             FROM public.superadmin_settings_general_records
            WHERE deleted_at IS NULL
            ORDER BY updated_at DESC NULLS LAST, settings_key DESC
            LIMIT 1`,
        )) as Array<{ platform_state?: string; cgst_rate?: string; sgst_rate?: string; igst_rate?: string }>;
      } catch (err) {
        if (!isMissingTableError(err)) throw err;
      }

      const graceDays = Math.max(1, Number(policyRows[0]?.grace_days_before_suspension ?? DEFAULT_FAILURE_POLICY.graceDaysBeforeSuspension));
      const subRows = (await ds.query(`
          SELECT s.id::text AS subscription_id, s.library_id::text AS library_id,
                 l.name AS library_name, l.legal_business_name, l.address, l.city, l.state, l.postal_code,
                 l.tax_registration_number AS gstin, l.contact_email, l.contact_phone,
                 p.name AS plan_name, s.billing_cycle, s.recurring_amount_minor::text AS recurring_amount_minor
          FROM public.superadmin_saas_subscriptions s
          INNER JOIN public.libraries l ON l.id = s.library_id AND l.deleted_at IS NULL
          LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
          WHERE s.deleted_at IS NULL
            AND UPPER(COALESCE(NULLIF(BTRIM(s.currency), ''), 'INR')) = 'INR'
            AND COALESCE(s.recurring_amount_minor, 0) > 0
            AND (s.starts_at IS NULL OR s.starts_at <= $2::timestamptz)
            AND (
              UPPER(s.status) IN ('PAST_DUE', 'GRACE_PERIOD')
              OR (
                UPPER(s.status) = 'ACTIVE'
                AND COALESCE(s.auto_renewal, false) = true
                AND (s.expires_at IS NULL OR s.expires_at > $2::timestamptz)
                AND (
                  (UPPER(COALESCE(s.billing_cycle, 'MONTHLY')) = 'MONTHLY' AND s.renewal_date IS NULL AND s.expires_at IS NULL)
                  OR (s.renewal_date IS NOT NULL AND s.renewal_date <= ($2::timestamptz + ($1::int * INTERVAL '1 day'))::date)
                  OR (s.expires_at IS NOT NULL AND s.expires_at <= $2::timestamptz + ($1::int * INTERVAL '1 day'))
                )
              )
            )
          ORDER BY s.updated_at DESC, s.id DESC
        `, [graceDays, monthEndIso])) as BillableSubRow[];

      const gstCfg = settingsRows[0];
      const platformState = String(gstCfg?.platform_state ?? '');
      const cgstRate = parseOptionalRate(gstCfg?.cgst_rate);
      const sgstRate = parseOptionalRate(gstCfg?.sgst_rate);
      const igstRate = parseOptionalRate(gstCfg?.igst_rate);
      const dueDate = computeDueDate(refDateIso, graceDays);
      const createdInvoiceNumbers: string[] = [];
      let skippedCount = 0;

      await ds.transaction(async (manager) => {
        await manager.query(`SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`, [`sa-auto-invoice:${params.billingMonth}`]);
        for (const sub of subRows) {
          const shortSub = sub.subscription_id.replace(/-/g, '').slice(0, 8).toUpperCase();
          const invoiceNumber = `INV-${compactMonth}-${shortSub}`;
          const cycle = mapCycle(sub.billing_cycle);
          const cycleMonths = getCycleMonths(sub.billing_cycle);
          const storageCycle = String(sub.billing_cycle ?? 'MONTHLY').toUpperCase();
          const existing = (await manager.query(
            `SELECT id FROM public.superadmin_billing_invoices_records
              WHERE deleted_at IS NULL
                AND library_id = $1
                AND UPPER(COALESCE(status, '')) NOT IN ('REFUNDED', 'VOID', 'CANCELLED', 'DRAFT')
                AND (
                  invoice_number = $2
                  OR (
                    UPPER(COALESCE(billing_cycle, '')) IN (UPPER($6), UPPER($7))
                    AND (CASE WHEN invoice_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN SUBSTRING(invoice_date FROM 1 FOR 10)::date ELSE (TIMEZONE('UTC', updated_at))::date END)
                        > ($3::date - ($4::int * INTERVAL '1 month'))::date
                    AND (CASE WHEN invoice_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN SUBSTRING(invoice_date FROM 1 FOR 10)::date ELSE (TIMEZONE('UTC', updated_at))::date END)
                        <= ($3::date + ($5::int * INTERVAL '1 day'))::date
                  )
                )
              LIMIT 1`,
            [sub.library_id, invoiceNumber, refDateIso, cycleMonths, graceDays, cycle, storageCycle],
          )) as Array<{ id?: string }>;
          if (existing.length > 0) {
            skippedCount += 1;
            continue;
          }

          const subtotal = fromMinorPaise(BigInt(sub.recurring_amount_minor ?? '0'));
          if (subtotal <= 0) { skippedCount += 1; continue; }

          const taxType = resolveTaxType(platformState, sub.state);
          const tax = computeGstSplit({ subtotal, discount: 0, taxType, cgstRate, sgstRate, igstRate });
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
            date: refDateIso, dueDate, amount: tax.totalAmount, subtotal, discount: 0,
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
