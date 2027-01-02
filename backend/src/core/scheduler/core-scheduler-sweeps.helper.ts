// RESPONSIBILITY: Concern-split SQL helpers for scheduled GST auto-invoicing (intra/inter parity) and non-destructive archival rule evaluation.
// FLOW: CoreBackgroundSchedulerService -> core-scheduler-sweeps.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';

const normalizeState = (v: unknown): string => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const parsePercentToScaled = (percent: unknown, fallback: number): { num: bigint; den: bigint } => {
  const raw = typeof percent === 'string' ? percent.trim() : percent;
  const n = raw === null || raw === undefined || raw === '' ? Number.NaN : Number(raw);
  const safe = Number.isFinite(n) && n >= 0 && n <= 50 ? n : fallback;
  const fixed = safe.toFixed(4);
  const [intPart = '0', fracPart = '0000'] = fixed.split('.');
  return { num: BigInt(`${intPart}${fracPart}`), den: 1_000_000n };
};
const applyPercentMinor = (minor: bigint, percent: unknown, fallback: number): bigint => {
  const { num, den } = parsePercentToScaled(percent, fallback);
  return (minor * num + den / 2n) / den;
};
const isMissingTableError = (err: unknown): boolean => {
  const obj = err && typeof err === 'object' ? (err as { code?: unknown; driverError?: { code?: unknown } }) : null;
  return (obj?.code ?? obj?.driverError?.code) === '42P01';
};
const getCycleMonths = (raw: string): number => {
  const upper = String(raw ?? '').toUpperCase();
  if (upper === 'YEARLY') return 12;
  if (upper === 'HALF_YEARLY') return 6;
  if (upper === 'QUARTERLY') return 3;
  return 1;
};

interface BillableSubRow {
  readonly sub_id: string;
  readonly library_id: string;
  readonly lib_name: string;
  readonly legal_business_name: string | null;
  readonly address: string | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly postal_code: string | null;
  readonly tax_registration_number: string | null;
  readonly contact_email: string | null;
  readonly contact_phone: string | null;
  readonly billing_cycle: string;
  readonly minor: string;
  readonly plan_name: string | null;
}

const mapDisplayCycle = (raw: string): 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Annual' => {
  const upper = String(raw ?? '').toUpperCase();
  if (upper === 'YEARLY') return 'Annual';
  if (upper === 'HALF_YEARLY') return 'Half-Yearly';
  if (upper === 'QUARTERLY') return 'Quarterly';
  return 'Monthly';
};

/** Generates idempotent Pending GST invoices matching manual auto-generate intra/inter, cycle, and GST settings rules. */
export async function runScheduledAutoInvoiceSweep(dataSource: DataSource, now: Date): Promise<number> {
  const istFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });
  const month = istFmt.format(now).slice(0, 7);
  const compact = month.replace('-', '');
  const policyRows = (await dataSource.query(
    `SELECT grace_days_before_suspension FROM public.superadmin_billing_failure_policies WHERE id = 'default' LIMIT 1`,
  )) as Array<{ grace_days_before_suspension?: number }>;
  let settingsRows: Array<{ platform_state?: string; cgst_rate?: string; sgst_rate?: string; igst_rate?: string }> = [];
  try {
    settingsRows = (await dataSource.query(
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

  const graceDays = Math.max(1, Number(policyRows[0]?.grace_days_before_suspension ?? 7));
  const subs = (await dataSource.query(
    `SELECT s.id::text AS sub_id, s.library_id::text AS library_id, l.name AS lib_name,
            l.legal_business_name, l.address, l.city, l.state, l.postal_code,
            l.tax_registration_number, l.contact_email, l.contact_phone,
            s.billing_cycle, s.recurring_amount_minor::text AS minor, p.name AS plan_name
       FROM public.superadmin_saas_subscriptions s
       JOIN public.libraries l ON l.id = s.library_id AND l.deleted_at IS NULL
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
      ORDER BY s.updated_at DESC, s.id DESC`,
    [graceDays, now.toISOString()],
  )) as BillableSubRow[];

  const gstCfg = settingsRows[0];
  const platformState = normalizeState(gstCfg?.platform_state);
  const invoiceDate = istFmt.format(now);
  const dueDate = istFmt.format(new Date(now.getTime() + graceDays * 86_400_000));

  let created = 0;
  for (const sub of subs) {
    const invoiceId = randomUUID();
    const invNum = `INV-${compact}-${sub.sub_id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    const subMinor = BigInt(sub.minor);
    const tenantState = normalizeState(sub.state);
    const taxType: 'intra' | 'inter' = tenantState && (!platformState || platformState !== tenantState) ? 'inter' : 'intra';
    const cgstMinor = taxType === 'intra' ? applyPercentMinor(subMinor, gstCfg?.cgst_rate, 9) : 0n;
    const sgstMinor = taxType === 'intra' ? applyPercentMinor(subMinor, gstCfg?.sgst_rate, 9) : 0n;
    const igstMinor = taxType === 'inter' ? applyPercentMinor(subMinor, gstCfg?.igst_rate, 18) : 0n;
    const total = Number(subMinor + cgstMinor + sgstMinor + igstMinor) / 100;
    const subtotal = Number(subMinor) / 100;
    const cycle = mapDisplayCycle(sub.billing_cycle);
    const cycleMonths = getCycleMonths(sub.billing_cycle);
    const storageCycle = String(sub.billing_cycle ?? 'MONTHLY').toUpperCase();
    const cityStatePin = [sub.city, sub.state, sub.postal_code].filter((x) => Boolean(x && String(x).trim())).join(', ');
    const items = [{ description: `${sub.plan_name ?? 'SaaS Plan'} (${cycle} — ${month})`, quantity: 1, rate: subtotal, amount: subtotal, sacCode: '998314' }];

    const inserted = await dataSource.transaction(async (tx) => {
      await tx.query(`SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`, [`sa-auto-invoice:${month}`]);
      const dupRows = (await tx.query(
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
        [sub.library_id, invNum, invoiceDate, cycleMonths, graceDays, cycle, storageCycle],
      )) as Array<{ id?: string }>;
      if (dupRows.length > 0) return false;

      const rows = (await tx.query(
        `INSERT INTO public.superadmin_billing_invoices_records (
           id, invoice_number, library_id, tenant, legal_name, billing_address, city_state_pin,
           invoice_date, due_date, amount, subtotal, discount, cgst, sgst, igst, tax_type,
           status, method, gateway, gst, phone, email, plan_name, billing_cycle,
           paid_amount, balance_due, retry_count, webhook_verified, items, revision, updated_at
         ) VALUES (
           $1,$2,$3,$4,$5,$6,$7,
           $8,$9,$10,$11,0,$12,$13,$14,$15,
           'Pending','Direct Transfer','Direct Transfer',$16,$17,$18,$19,$20,
           0,$10,0,false,$21::jsonb,0,NOW()
         ) ON CONFLICT (invoice_number) WHERE deleted_at IS NULL DO NOTHING RETURNING id`,
        [
          invoiceId, invNum, sub.library_id, sub.lib_name,
          sub.legal_business_name ?? null, sub.address ?? null, cityStatePin || null,
          invoiceDate, dueDate, total, subtotal,
          Number(cgstMinor) / 100, Number(sgstMinor) / 100, Number(igstMinor) / 100, taxType,
          String(sub.tax_registration_number ?? '').trim(),
          sub.contact_phone ?? null, sub.contact_email ?? null,
          sub.plan_name ?? 'Platform Subscription', cycle,
          JSON.stringify(items),
        ],
      )) as Array<{ id?: string }>;

      if (rows.length === 0) return false;
      const payload = { invoiceNumber: invNum, libraryId: sub.library_id, subscriptionId: sub.sub_id, taxType, total, billingCycle: cycle };
      await tx.query(
        `INSERT INTO public.audit_logs (id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, library_id, new_value)
         VALUES ($1::uuid, 'SYSTEM_SCHEDULER', 'BILLING.INVOICE.AUTO_GENERATED', NOW(), 'SUCCESS', 'BILLING_INVOICE', $2, $3::uuid, $4::jsonb)`,
        [randomUUID(), invoiceId, sub.library_id, JSON.stringify(payload)],
      );
      await tx.query(
        `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
         VALUES ($1::uuid, $2::uuid, 'BILLING.INVOICE.CREATED', $3::uuid, $4::jsonb, 1, NOW(), 0, 'PENDING')`,
        [randomUUID(), randomUUID(), invoiceId, JSON.stringify(payload)],
      );
      return true;
    });
    if (inserted) created += 1;
  }
  return created;
}

/** Evaluates both UI-managed archival policy rules and legacy retention rules non-destructively. */
export async function runScheduledArchiveEvaluation(dataSource: DataSource, now: Date): Promise<number> {
  const executedAt = now.toISOString();
  const policyRules = (await dataSource.query(
    `SELECT id, entity_type, retention_period_days, archive_after_days
       FROM public.superadmin_data_archival_policies_records
      WHERE deleted_at IS NULL AND id LIKE 'rule:%' AND COALESCE(is_enabled, true) = true LIMIT 100`,
  ).catch(() => [])) as Array<{ id: string; entity_type?: string; retention_period_days?: number; archive_after_days?: number }>;

  let eligibleRecords = 0;
  for (const rule of policyRules) {
    const days = Math.max(30, Number(rule.archive_after_days ?? rule.retention_period_days ?? 365));
    await dataSource.query(
      `UPDATE public.superadmin_data_archival_policies_records SET last_run_at = $2, updated_at = NOW() WHERE id = $1`,
      [rule.id, executedAt],
    );
    if (rule.entity_type === 'SECURITY_AUDIT_TRAILS') {
      const oldLogs = (await dataSource.query(
        `SELECT COUNT(*)::int AS cnt FROM public.audit_logs WHERE occurred_at < NOW() - ($1::int * INTERVAL '1 day')`,
        [days],
      )) as Array<{ cnt?: number }>;
      eligibleRecords += Number(oldLogs[0]?.cnt ?? 0);
    }
  }

  const legacyRules = (await dataSource.query(
    `SELECT id, entity_type, retention_period_days FROM public.superadmin_retention_rules WHERE deleted_at IS NULL AND COALESCE(is_enabled, true) = true`,
  ).catch(() => [])) as Array<{ id: string; entity_type: string; retention_period_days: number }>;
  if (legacyRules.length > 0) {
    await dataSource.query(
      `UPDATE public.superadmin_retention_rules SET last_run_at = NOW(), updated_at = NOW() WHERE deleted_at IS NULL AND COALESCE(is_enabled, true) = true`,
    ).catch(() => undefined);
  }

  const totalEvaluated = policyRules.length + legacyRules.length;
  if (totalEvaluated > 0) {
    const holds = (await dataSource.query(
      `SELECT COUNT(*)::int AS cnt FROM public.superadmin_data_archival_policies_records WHERE deleted_at IS NULL AND id LIKE 'record:%' AND legal_hold = true`,
    ).catch(() => [{ cnt: 0 }])) as Array<{ cnt?: number }>;
    await dataSource.query(
      `INSERT INTO public.audit_logs (id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, new_value)
       VALUES ($1::uuid, 'SYSTEM_SCHEDULER', 'ARCHIVE.RETENTION.EVALUATED', NOW(), 'SUCCESS', 'RETENTION_POLICY', 'scheduler', $2::jsonb)`,
      [
        randomUUID(),
        JSON.stringify({
          evaluatedRules: totalEvaluated,
          evaluatedPolicyRules: policyRules.length,
          evaluatedLegacyRules: legacyRules.length,
          eligibleRecords,
          skippedLegalHold: Number(holds[0]?.cnt ?? 0),
          mode: 'NON_DESTRUCTIVE_EVALUATION',
        }),
      ],
    );
  }
  return totalEvaluated;
}
