// RESPONSIBILITY: Active blacklist enforcement helper before Admin member enrollment (S06 #1).
// FLOW: insertMemberAndClaimResources -> assertAdminApplicantNotBlacklisted -> PostgreSQL (admin_blacklist_entries)

import { AdminMembersDirectoryConflictException } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions.js';

import type { EntityManager } from 'typeorm';

export async function assertAdminApplicantNotBlacklisted(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  phone: string,
): Promise<void> {
  const phoneDigits = String(phone ?? '').replace(/\D/g, '').slice(-10);
  if (phoneDigits.length < 7) return;
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_blacklist_entries
      WHERE library_id = $1::uuid AND deleted_at IS NULL
        AND status::text = 'BLACKLISTED'
        AND (ban_valid_until IS NULL OR ban_valid_until >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)
        AND (ban_scope::text = 'NETWORK_WIDE' OR branch_id = $2::uuid)
        AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $3
      LIMIT 1`,
    [libraryId, branchId, phoneDigits],
  )) as Array<{ id: string }>;
  if (rows[0]) {
    throw new AdminMembersDirectoryConflictException('Applicant is currently blacklisted and cannot be enrolled');
  }
}
