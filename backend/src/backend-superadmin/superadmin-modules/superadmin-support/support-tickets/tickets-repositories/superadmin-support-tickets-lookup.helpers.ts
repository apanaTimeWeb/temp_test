// RESPONSIBILITY: Module-local lookup SQL helpers for active libraries and superadmin/platform_admin support agents.
// FLOW: SuperadminSupportTicketsSearchRepository -> superadmin-support-tickets-lookup.helpers.ts -> PostgreSQL

import { SUPERADMIN_SUPPORT_TICKETS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-constants/superadmin-support-tickets-constants.js';
import { escapeLikePattern } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-search.helpers.js';
import type {
  SupportTicketAgentOption,
  SupportTicketLibraryOption,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

interface SqlRunner {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

export async function querySupportLibraries(ds: SqlRunner, search?: string): Promise<SupportTicketLibraryOption[]> {
  const clean = search?.trim() ?? '';
  const params: unknown[] = [SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_LOOKUP_LIMIT];
  let where = 'deleted_at IS NULL';
  if (clean) {
    params.push(`%${escapeLikePattern(clean)}%`);
    where += ` AND (name ILIKE $2 ESCAPE '\\' OR code ILIKE $2 ESCAPE '\\' OR city ILIKE $2 ESCAPE '\\' OR COALESCE(owner_name, '') ILIKE $2 ESCAPE '\\')`;
  }
  const rows = (await ds.query(
    `SELECT id::text AS id, code, name, city, owner_name, contact_email, contact_phone, status
       FROM public.libraries WHERE ${where} ORDER BY name ASC, id ASC LIMIT $1::int`,
    params,
  )) as Array<{
    id: string; code: string; name: string; city: string;
    owner_name: string | null; contact_email: string | null; contact_phone: string | null; status: string;
  }>;
  return rows.map((r) => ({
    id: r.id, code: r.code, name: r.name, city: r.city,
    ownerName: r.owner_name, contactEmail: r.contact_email, contactPhone: r.contact_phone, status: r.status,
  }));
}

export async function querySupportAgents(ds: SqlRunner): Promise<SupportTicketAgentOption[]> {
  const rows = (await ds.query(
    `SELECT DISTINCT u.id::text AS id,
            COALESCE(NULLIF(BTRIM(u.display_name), ''), u.email) AS display_name,
            u.email, r.name AS role_name
       FROM public.users u
       JOIN public.role_user_assignments rua ON rua.user_id = u.id
       JOIN public.roles r ON r.id = rua.role_id
      WHERE u.deleted_at IS NULL
        AND UPPER(COALESCE(u.status, 'ACTIVE')) = 'ACTIVE'
        AND LOWER(r.name) IN ('superadmin', 'platform_admin')
      ORDER BY display_name ASC, id ASC`,
  )) as Array<{ id: string; display_name: string; email: string; role_name: string }>;
  return rows.map((r) => ({
    id: r.id, displayName: r.display_name, email: r.email, roleName: r.role_name,
  }));
}
