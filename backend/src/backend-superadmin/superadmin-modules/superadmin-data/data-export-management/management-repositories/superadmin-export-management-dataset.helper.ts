// RESPONSIBILITY: Parameterized PostgreSQL dataset reader for local export-management artifacts (real Reading Room tables + strict tenant/branch scoping).
// FLOW: SuperadminExportManagementStoreRepository -> dataset.helper.ts -> live PostgreSQL rows

import type { DataSource } from 'typeorm';

type QueryBuilder = (libIdx: number | null, branchIdx: number | null) => string;

const ENTITY_QUERIES: Record<string, QueryBuilder> = {
  LIBRARIES: (lib) =>
    `SELECT id::text, code, name, city, state, status, created_at FROM public.libraries WHERE deleted_at IS NULL${lib ? ` AND id = $${lib}::uuid` : ''} ORDER BY created_at DESC LIMIT 5000`,
  BRANCHES: (lib, br) =>
    `SELECT id::text, library_id::text, code, name, city, status, capacity, created_at FROM public.branches WHERE deleted_at IS NULL${lib ? ` AND library_id = $${lib}::uuid` : ''}${br ? ` AND id = $${br}::uuid` : ''} ORDER BY created_at DESC LIMIT 5000`,
  MEMBERS: (lib, br) =>
    `SELECT id::text, library_id::text, branch_id::text, member_code, name, email, phone, status, fee_status, join_date::text AS join_date, expiry_date::text AS expiry_date, total_paid_minor, due_fee_minor, currency FROM public.admin_members WHERE deleted_at IS NULL${lib ? ` AND library_id = $${lib}::uuid` : ''}${br ? ` AND branch_id = $${br}::uuid` : ''} ORDER BY created_at DESC LIMIT 5000`,
  SEATS: (lib, br) =>
    `SELECT id::text, library_id::text, branch_id::text, seat_code, zone_label, status, maintenance_note, last_maintenance_date::text AS last_maintenance_date FROM public.admin_seats WHERE deleted_at IS NULL${lib ? ` AND library_id = $${lib}::uuid` : ''}${br ? ` AND branch_id = $${br}::uuid` : ''} ORDER BY created_at DESC LIMIT 5000`,
  LOCKERS: (lib, br) =>
    `SELECT id::text, library_id::text, branch_id::text, locker_code, status, key_number, seat_number, allotted_date::text AS allotted_date, expiry_date::text AS expiry_date, lost_key_reported, lost_key_fine_minor FROM public.admin_lockers WHERE deleted_at IS NULL${lib ? ` AND library_id = $${lib}::uuid` : ''}${br ? ` AND branch_id = $${br}::uuid` : ''} ORDER BY created_at DESC LIMIT 5000`,
  PAYMENTS: (lib, br) =>
    `SELECT id::text, library_id::text, branch_id::text, receipt_number, member_id::text, payment_date::text AS payment_date, amount_minor, late_fee_minor, currency, mode, status, txn_id FROM public.admin_payments WHERE deleted_at IS NULL${lib ? ` AND library_id = $${lib}::uuid` : ''}${br ? ` AND branch_id = $${br}::uuid` : ''} ORDER BY created_at DESC LIMIT 5000`,
  SHIFTS: (lib, br) =>
    `SELECT id::text, library_id::text, branch_id::text, name, start_time, end_time, capacity, monthly_price_minor, currency, active FROM public.admin_shifts WHERE deleted_at IS NULL${lib ? ` AND library_id = $${lib}::uuid` : ''}${br ? ` AND branch_id = $${br}::uuid` : ''} ORDER BY created_at DESC LIMIT 5000`,
  EXPENSES: (lib, br) =>
    `SELECT id::text, library_id::text, branch_id::text, expense_date::text AS expense_date, category_name, description, amount_minor, currency, mode, vendor_name, voucher_no, status FROM public.admin_expenses WHERE deleted_at IS NULL${lib ? ` AND library_id = $${lib}::uuid` : ''}${br ? ` AND branch_id = $${br}::uuid` : ''} ORDER BY created_at DESC LIMIT 5000`,
  SUBSCRIPTIONS: (lib) =>
    `SELECT id::text, library_id::text, plan_id::text, status, billing_cycle, recurring_amount_minor, currency, starts_at, expires_at, renewal_date::text AS renewal_date, created_at FROM public.superadmin_saas_subscriptions WHERE deleted_at IS NULL${lib ? ` AND library_id = $${lib}::uuid` : ''} ORDER BY created_at DESC LIMIT 5000`,
  INVOICES: (lib) =>
    `SELECT id::text, invoice_number, library_id::text, tenant, plan_name, billing_cycle, invoice_date::text AS invoice_date, due_date::text AS due_date, amount, subtotal, discount, cgst, sgst, igst, tax_type, paid_amount, balance_due, status, updated_at FROM public.superadmin_billing_invoices_records WHERE deleted_at IS NULL${lib ? ` AND library_id::text = $${lib}::text` : ''} ORDER BY updated_at DESC LIMIT 5000`,
  AUDIT_LOGS: (lib) =>
    `SELECT id::text, actor_role, operation, outcome, resource_type, resource_id, library_id::text, reason, occurred_at FROM public.audit_logs WHERE 1=1${lib ? ` AND library_id = $${lib}::uuid` : ''} ORDER BY occurred_at DESC LIMIT 5000`,
  SUPPORT_TICKETS: (lib) =>
    `SELECT id::text, library_id::text, tenant_name, subject, category, priority, status, created_at FROM public.superadmin_support_tickets_records WHERE deleted_at IS NULL${lib ? ` AND library_id::text = $${lib}::text` : ''} ORDER BY created_at DESC LIMIT 5000`,
};

const BRANCH_SCOPED_ENTITIES = new Set(['BRANCHES', 'MEMBERS', 'SEATS', 'LOCKERS', 'PAYMENTS', 'SHIFTS', 'EXPENSES']);

function resolveEntityAlias(entity: string): string {
  switch (entity) {
    case 'PATRONS':
    case 'STUDENTS':
    case 'USAGE':
      return 'MEMBERS';
    case 'FINANCIALS':
    case 'BILLING':
    case 'FINANCE':
      return 'PAYMENTS';
    case 'CONFIGURATIONS':
      return 'BRANCHES';
    case 'SECURITY':
    case 'LOGS':
      return 'AUDIT_LOGS';
    default:
      return entity;
  }
}

export async function queryExportDatasetsAsync(
  ds: DataSource,
  entities: readonly string[],
  libraryId: string | null,
  branchId: string | null,
): Promise<Record<string, ReadonlyArray<Record<string, unknown>>>> {
  const result: Record<string, ReadonlyArray<Record<string, unknown>>> = {};
  const uniqueEntities = Array.from(new Set(entities.map((e) => e.trim().toUpperCase()).filter(Boolean)));
  const targets = uniqueEntities.length > 0 ? uniqueEntities : ['MEMBERS'];

  for (const entity of targets) {
    const alias = resolveEntityAlias(entity);
    const builder = ENTITY_QUERIES[alias];
    if (!builder) {
      result[entity] = [];
      continue;
    }
    const params: string[] = [];
    let libIdx: number | null = null;
    let brIdx: number | null = null;
    if (libraryId) {
      params.push(libraryId);
      libIdx = params.length;
    }
    if (branchId && BRANCH_SCOPED_ENTITIES.has(alias)) {
      params.push(branchId);
      brIdx = params.length;
    }
    const rows = (await ds.query(builder(libIdx, brIdx), params)) as Array<Record<string, unknown>>;
    result[entity] = rows;
  }
  return result;
}
