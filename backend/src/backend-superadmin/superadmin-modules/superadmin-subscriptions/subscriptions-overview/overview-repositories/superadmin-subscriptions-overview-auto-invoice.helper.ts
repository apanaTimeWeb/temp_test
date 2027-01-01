// RESPONSIBILITY: Atomically emits an idempotent Pending GST invoice inside subscriptions-overview when a paid manual subscription is created (zero cross-submodule imports).
// FLOW: SuperadminSubscriptionsOverviewSearchRepository.commitMutationWithHistoryAsync -> auto-invoice.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import type { SuperadminSubscriptionViewRecord } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

interface SqlExecutor {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const normalizeState = (v: unknown): string => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const parsePercentToScaled = (percent: unknown, fallback: number): { num: bigint; den: bigint } => {
  const raw = typeof percent === 'string' ? percent.trim() : percent;
  const n = raw === null || raw === undefined || raw === '' ? Number.NaN : Number(raw);
  const safe = Number.isFinite(n) && n >= 0 && n <= 50 ? n : fallback;
  const fixed = safe.toFixed(4);
  const [intPart = '0', fracPart = '0000'] = fixed.split('.');
  return { num: BigInt(`${intPart}${fracPart}`), den: 1_000_000n };
};
const isMissingTableError = (err: unknown): boolean => {
  const obj = err && typeof err === 'object' ? (err as { code?: unknown; driverError?: { code?: unknown } }) : null;
  return (obj?.code ?? obj?.driverError?.code) === '42P01';
};
const applyPercent = (minor: bigint, percent: unknown, fallback: number): bigint => {
  const { num, den } = parsePercentToScaled(percent, fallback);
  return (minor * num + den / 2n) / den;
};

function toDisplayCycle(raw: string): 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Annual' {
  const upper = String(raw ?? '').toUpperCase();
  if (upper === 'YEARLY') return 'Annual';
  if (upper === 'HALF_YEARLY') return 'Half-Yearly';
  if (upper === 'QUARTERLY') return 'Quarterly';
  return 'Monthly';
}

export async function createInitialInvoiceForSubscriptionTx(
  tx: SqlExecutor,
  record: SuperadminSubscriptionViewRecord,
): Promise<string | null> {
  if (record.revision !== 0 || record.status !== 'ACTIVE' || !UUID_RE.test(record.libraryId)) return null;
  const minorRaw = String(record.recurringAmountMinor ?? '0').trim();
  if (!/^\d+$/.test(minorRaw)) return null;
  const subtotalMinor = BigInt(minorRaw);
  if (subtotalMinor <= 0n) return null;

  const billingMonth = (record.startsAt || new Date().toISOString()).slice(0, 7).replace('-', '');
  const shortSub = record.id.replace(/-/g, '').slice(0, 8).toUpperCase();
  const invoiceNumber = `INV-${billingMonth}-${shortSub}`;

  // Run transaction queries sequentially to avoid concurrent multiplexing on a single QueryRunner.
  const libRows = (await tx.query(
    `SELECT name, legal_business_name, address, city, state, postal_code, tax_registration_number, contact_email, contact_phone
       FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [record.libraryId],
  )) as Array<Record<string, unknown>>;
  let settingsRows: Array<{ platform_state?: string; cgst_rate?: string; sgst_rate?: string; igst_rate?: string }> = [];
  try {
    settingsRows = (await tx.query(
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
  let policyRows: Array<{ grace_days_before_suspension?: number }> = [];
  try {
    policyRows = (await tx.query(
      `SELECT grace_days_before_suspension FROM public.superadmin_billing_failure_policies WHERE id = 'default' LIMIT 1`,
    )) as Array<{ grace_days_before_suspension?: number }>;
  } catch (err) {
    if (!isMissingTableError(err)) throw err;
  }

  const lib = libRows[0] ?? {};
  const gstCfg = settingsRows[0];
  const platformState = normalizeState(gstCfg?.platform_state);
  const tenantState = normalizeState(lib.state);
  const taxType: 'intra' | 'inter' = tenantState && (!platformState || platformState !== tenantState) ? 'inter' : 'intra';
  const cgstMinor = taxType === 'intra' ? applyPercent(subtotalMinor, gstCfg?.cgst_rate, 9) : 0n;
  const sgstMinor = taxType === 'intra' ? applyPercent(subtotalMinor, gstCfg?.sgst_rate, 9) : 0n;
  const igstMinor = taxType === 'inter' ? applyPercent(subtotalMinor, gstCfg?.igst_rate, 18) : 0n;
  const totalMinor = subtotalMinor + cgstMinor + sgstMinor + igstMinor;

  const subtotal = Number(subtotalMinor) / 100;
  const total = Number(totalMinor) / 100;
  const graceDays = Math.max(1, Number(policyRows[0]?.grace_days_before_suspension ?? 7));
  const istFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });
  const todayIso = istFmt.format(new Date());
  const dueDate = istFmt.format(new Date(Date.now() + graceDays * 86_400_000));
  const cycle = toDisplayCycle(record.billingCycle);
  const cityStatePin = [lib.city, lib.state, lib.postal_code].filter((x) => Boolean(x && String(x).trim())).join(', ');
  const items = [{ description: `${record.planName || 'SaaS Plan'} (${cycle} — Initial)`, quantity: 1, rate: subtotal, amount: subtotal, sacCode: '998314' }];

  const inserted = (await tx.query(
    `INSERT INTO public.superadmin_billing_invoices_records (
       id, invoice_number, library_id, tenant, legal_name, billing_address, city_state_pin,
       invoice_date, due_date, amount, subtotal, discount, cgst, sgst, igst, tax_type,
       status, method, gateway, gst, phone, email, contact, plan_name, billing_cycle,
       paid_amount, balance_due, retry_count, failure_reason, webhook_verified, credit_note_id,
       items, revision, updated_at
     ) VALUES (
       $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,0,$12,$13,$14,$15,
       'Pending','Direct Transfer','Direct Transfer',$16,$17,$18,NULL,$19,$20,
       0,$10,0,NULL,false,NULL,$21::jsonb,0,NOW()
     ) ON CONFLICT (invoice_number) WHERE deleted_at IS NULL DO NOTHING
     RETURNING id`,
    [
      randomUUID(), invoiceNumber, record.libraryId,
      String(lib.name ?? record.libraryName ?? 'Library Account'),
      lib.legal_business_name ? String(lib.legal_business_name) : null,
      lib.address ? String(lib.address) : null,
      cityStatePin || null,
      todayIso, dueDate, total, subtotal,
      Number(cgstMinor) / 100, Number(sgstMinor) / 100, Number(igstMinor) / 100, taxType,
      String(lib.tax_registration_number ?? '').trim(),
      lib.contact_phone ? String(lib.contact_phone) : null,
      lib.contact_email ? String(lib.contact_email) : null,
      record.planName || 'Platform Subscription',
      cycle,
      JSON.stringify(items),
    ],
  )) as Array<{ id?: string }>;
  return inserted.length > 0 ? invoiceNumber : null;
}
