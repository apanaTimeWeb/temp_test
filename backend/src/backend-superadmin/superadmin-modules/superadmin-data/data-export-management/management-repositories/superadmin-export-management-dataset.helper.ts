// RESPONSIBILITY: Parameterized PostgreSQL dataset reader for local export-management artifacts (strict allowlist + tenant/branch scoping).
// FLOW: SuperadminExportManagementStoreRepository -> dataset.helper.ts -> live PostgreSQL rows

import type { DataSource } from 'typeorm';

const ENTITY_QUERIES: Record<
  string,
  (libIdx: number | null, branchIdx: number | null) => string
> = {
  LIBRARIES: (lib) =>
    `SELECT id::text, code, name, city, state, status, created_at FROM public.libraries WHERE deleted_at IS NULL${lib ? ` AND id = $${lib}::uuid` : ''} ORDER BY created_at DESC LIMIT 5000`,
  BRANCHES: (lib, br) =>
    `SELECT id::text, library_id::text, code, name, city, status, capacity, created_at FROM public.branches WHERE deleted_at IS NULL${lib ? ` AND library_id = $${lib}::uuid` : ''}${br ? ` AND id = $${br}::uuid` : ''} ORDER BY created_at DESC LIMIT 5000`,
  SUBSCRIPTIONS: (lib) =>
    `SELECT id::text, library_id::text, plan_name, status, billing_cycle, amount_minor, currency, current_period_end, created_at FROM public.superadmin_saas_subscriptions WHERE deleted_at IS NULL${lib ? ` AND library_id = $${lib}::uuid` : ''} ORDER BY created_at DESC LIMIT 5000`,
  INVOICES: (lib) =>
    `SELECT id::text, invoice_number, library_name, plan_name, billing_cycle, amount, tax_amount, total_amount, status, due_date, created_at FROM public.superadmin_billing_invoices_records WHERE deleted_at IS NULL${lib ? ` AND library_id::text = $${lib}::text` : ''} ORDER BY created_at DESC LIMIT 5000`,
  AUDIT_LOGS: (lib) =>
    `SELECT id::text, actor_role, operation, outcome, resource_type, resource_id, library_id::text, reason, occurred_at FROM public.audit_logs WHERE 1=1${lib ? ` AND library_id = $${lib}::uuid` : ''} ORDER BY occurred_at DESC LIMIT 5000`,
  USAGE: (lib, br) =>
    `SELECT b.id::text AS branch_id, b.library_id::text, b.name AS branch_name, b.capacity, b.status, b.created_at FROM public.branches b WHERE b.deleted_at IS NULL${lib ? ` AND b.library_id = $${lib}::uuid` : ''}${br ? ` AND b.id = $${br}::uuid` : ''} ORDER BY b.created_at DESC LIMIT 5000`,
  SUPPORT_TICKETS: (lib) =>
    `SELECT id::text, ticket_number, library_name, subject, category, priority, status, created_at FROM public.superadmin_support_tickets_records WHERE deleted_at IS NULL${lib ? ` AND library_id::text = $${lib}::text` : ''} ORDER BY created_at DESC LIMIT 5000`,
};

export async function queryExportDatasetsAsync(
  ds: DataSource,
  entities: readonly string[],
  libraryId: string | null,
  branchId: string | null,
): Promise<Record<string, ReadonlyArray<Record<string, unknown>>>> {
  const result: Record<string, ReadonlyArray<Record<string, unknown>>> = {};
  const uniqueEntities = Array.from(new Set(entities.map((e) => e.trim().toUpperCase()).filter(Boolean)));
  const targets = uniqueEntities.length > 0 ? uniqueEntities : ['USAGE'];

  for (const entity of targets) {
    const alias =
      entity === 'MEMBERS' || entity === 'PATRONS' || entity === 'STUDENTS'
        ? 'USAGE'
        : entity === 'BILLING' || entity === 'FINANCE'
          ? 'INVOICES'
          : entity === 'SECURITY' || entity === 'LOGS'
            ? 'AUDIT_LOGS'
            : entity;
    const builder = ENTITY_QUERIES[alias];
    if (!builder) {
      result[entity] = [];
      continue;
    }
    const params: string[] = [];
    let libIdx: number | null = null;
    let brIdx: number | null = null;
    if (libraryId && (alias === 'LIBRARIES' || alias === 'BRANCHES' || alias === 'SUBSCRIPTIONS' || alias === 'INVOICES' || alias === 'AUDIT_LOGS' || alias === 'USAGE' || alias === 'SUPPORT_TICKETS')) {
      params.push(libraryId);
      libIdx = params.length;
    }
    if (branchId && (alias === 'BRANCHES' || alias === 'USAGE')) {
      params.push(branchId);
      brIdx = params.length;
    }
    const rows = (await ds.query(builder(libIdx, brIdx), params)) as Array<Record<string, unknown>>;
    result[entity] = rows;
  }
  return result;
}
