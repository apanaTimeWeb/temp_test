// RESPONSIBILITY: Removes retired superadmin.usage.quota_requests.* permissions and role bindings safely (idempotent).
// FLOW: run-master-migrations -> up() -> DELETE permission_role_assignments -> DELETE permissions

import type { MigrationInterface, QueryRunner } from 'typeorm';

const RETIRED_PERMISSION_KEYS = [
  'superadmin.usage.quota_requests.approve',
  'superadmin.usage.quota_requests.reject',
  'superadmin.usage.quota_requests.view',
] as const;

export class SuperadminUsageCleanupRemoveRetiredPermissions1796600000083 implements MigrationInterface {
  name = 'SuperadminUsageCleanupRemoveRetiredPermissions1796600000083';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(
      `DELETE FROM public.permission_role_assignments
       WHERE permission_id IN (
         SELECT id FROM public.permissions WHERE permission_key = ANY($1::text[])
       )`,
      [RETIRED_PERMISSION_KEYS],
    );
    await q.query(
      `DELETE FROM public.permissions WHERE permission_key = ANY($1::text[])`,
      [RETIRED_PERMISSION_KEYS],
    );
  }

  public async down(): Promise<void> {
    // Intentionally no-op: usage-quota-requests is permanently retired.
  }
}
