// RESPONSIBILITY: Shared types, formatters, library context loader, and library-level metadata sheet queries for exit exports.
// FLOW: bundle.helper.ts | exit-queries.helper.ts -> exit-meta-queries.helper.ts -> PostgreSQL

import type { DataSource } from 'typeorm';

import { SuperadminExportManagementNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-exceptions/superadmin-export-management-exceptions.js';

export interface ExitMediaRef {
  readonly branchCode: string;
  readonly folder: 'photos' | 'documents';
  readonly storageKey: string;
  readonly archiveName: string;
}

export interface ExitSheetData {
  readonly name: string;
  readonly rows: ReadonlyArray<Record<string, unknown>>;
}

export interface ExitBranchContext {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly city: string;
  readonly status: string;
  readonly capacity: number | null;
}

export interface ExitLibraryContext {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly city: string;
  readonly state: string | null;
  readonly status: string;
  readonly branches: readonly ExitBranchContext[];
}

export const toRupees = (minor: unknown): string => {
  if (minor === null || minor === undefined || minor === '') return '0.00';
  try {
    const raw = BigInt(String(minor));
    const neg = raw < 0n;
    const abs = neg ? -raw : raw;
    return `${neg ? '-' : ''}${abs / 100n}.${String(abs % 100n).padStart(2, '0')}`;
  } catch {
    const num = Number(minor);
    return Number.isFinite(num) ? (num / 100).toFixed(2) : '0.00';
  }
};

export const fmtDate = (val: unknown): string => {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
};

export const fmtIst = (val: unknown): string => {
  if (!val) return '';
  const dt = val instanceof Date ? val : new Date(String(val));
  if (Number.isNaN(dt.getTime())) return String(val);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: true,
  }).format(dt);
};

export const safeFilePart = (raw: string, fallback: string): string =>
  raw.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || fallback;

export async function loadExitLibraryContextAsync(ds: DataSource, libraryId: string, branchId: string | null): Promise<ExitLibraryContext> {
  const libs = (await ds.query(
    `SELECT id::text, code, name, city, state, status FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId],
  )) as Array<Record<string, unknown>>;
  if (!libs[0]) throw new SuperadminExportManagementNotFoundException('EXPORT.MANAGEMENT.LIBRARY_NOT_FOUND', `Library ${libraryId} was not found.`);
  const params: string[] = [libraryId];
  const brFilter = branchId ? (params.push(branchId), 'AND id = $2::uuid') : '';
  const branches = (await ds.query(
    `SELECT id::text, code, name, city, status, capacity FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ${brFilter} ORDER BY name ASC, id ASC`,
    params,
  )) as Array<Record<string, unknown>>;
  return {
    id: String(libs[0].id), code: String(libs[0].code ?? ''), name: String(libs[0].name ?? 'Library'),
    city: String(libs[0].city ?? ''), state: libs[0].state ? String(libs[0].state) : null, status: String(libs[0].status ?? ''),
    branches: branches.map((b) => ({
      id: String(b.id), code: String(b.code ?? 'BR'), name: String(b.name ?? 'Branch'),
      city: String(b.city ?? ''), status: String(b.status ?? ''), capacity: b.capacity == null ? null : Number(b.capacity),
    })),
  };
}

export async function queryLibraryMetaSheetsAsync(ds: DataSource, lib: ExitLibraryContext): Promise<ExitSheetData[]> {
  const [plans, coupons, subs, invoices, tickets, audits] = await Promise.all([
    ds.query(`SELECT name, duration_label, duration_days, price_minor, currency, branch_applicability, status::text FROM public.admin_membership_plans WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY name ASC`, [lib.id]),
    ds.query(`SELECT code, discount_type::text, discount_value, currency, used_count, max_uses, valid_from::text, valid_until::text, status::text FROM public.admin_coupons WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY code ASC`, [lib.id]),
    ds.query(`SELECT s.billing_cycle, s.status, s.recurring_amount_minor, s.currency, s.starts_at, s.expires_at, s.renewal_date::text, p.name AS plan_name FROM public.superadmin_saas_subscriptions s LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL ORDER BY s.starts_at DESC`, [lib.id]),
    ds.query(`SELECT invoice_number, plan_name, billing_cycle, invoice_date, due_date, subtotal, discount, cgst, sgst, igst, amount, paid_amount, balance_due, status FROM public.superadmin_billing_invoices_records WHERE library_id::text = $1::text AND deleted_at IS NULL ORDER BY updated_at DESC`, [lib.id]),
    ds.query(`SELECT ticket_code, category, priority, status, subject, description, created_at FROM public.admin_support_tickets WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at DESC`, [lib.id]),
    ds.query(`SELECT occurred_at, actor_role, operation, outcome, resource_type, resource_id, reason FROM public.audit_logs WHERE library_id = $1::uuid ORDER BY occurred_at DESC`, [lib.id]),
  ]) as Array<Array<Record<string, unknown>>>;
  return [
    { name: '02_Branches', rows: lib.branches.map((b) => ({ Branch_Code: b.code, Branch_Name: b.name, City: b.city, Status: b.status, Capacity: b.capacity ?? '' })) },
    { name: '03_Membership_Plans', rows: plans.map((r) => ({ Plan_Name: r.name ?? '', Duration: r.duration_label ?? '', Days: r.duration_days ?? '', Price: toRupees(r.price_minor), Currency: r.currency ?? 'INR', Applicability: r.branch_applicability ?? '', Status: r.status ?? '' })) },
    { name: '04_Coupons', rows: coupons.map((r) => ({ Code: r.code ?? '', Type: r.discount_type ?? '', Value: r.discount_value ?? '', Currency: r.currency ?? 'INR', Used: r.used_count ?? 0, Max: r.max_uses ?? '', Valid_From: fmtDate(r.valid_from), Valid_Until: fmtDate(r.valid_until), Status: r.status ?? '' })) },
    { name: '05_SaaS_Subscriptions', rows: subs.map((r) => ({ Plan: r.plan_name ?? '', Cycle: r.billing_cycle ?? '', Status: r.status ?? '', Recurring_Amount: toRupees(r.recurring_amount_minor), Currency: r.currency ?? 'INR', Starts: fmtIst(r.starts_at), Expires: fmtIst(r.expires_at), Renewal_Date: fmtDate(r.renewal_date) })) },
    { name: '06_SaaS_Invoices', rows: invoices.map((r) => ({ Invoice_No: r.invoice_number ?? '', Plan: r.plan_name ?? '', Cycle: r.billing_cycle ?? '', Date: r.invoice_date ?? '', Due: r.due_date ?? '', Subtotal: r.subtotal ?? '', Discount: r.discount ?? '', CGST: r.cgst ?? '', SGST: r.sgst ?? '', IGST: r.igst ?? '', Total: r.amount ?? '', Paid: r.paid_amount ?? '', Balance: r.balance_due ?? '', Status: r.status ?? '' })) },
    { name: '07_Support_Tickets', rows: tickets.map((r) => ({ Code: r.ticket_code ?? '', Category: r.category ?? '', Priority: r.priority ?? '', Status: r.status ?? '', Subject: r.subject ?? '', Description: r.description ?? '', Created: fmtIst(r.created_at) })) },
    { name: '08_Audit_Logs', rows: audits.map((r) => ({ Occurred_IST: fmtIst(r.occurred_at), Role: r.actor_role ?? '', Operation: r.operation ?? '', Outcome: r.outcome ?? '', Resource: r.resource_type ?? '', Resource_ID: r.resource_id ?? '', Reason: r.reason ?? '' })) },
  ];
}
