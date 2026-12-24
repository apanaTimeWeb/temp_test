// RESPONSIBILITY: Allows NULL branch_id on public.admin_notifications so library-level & 0-branch tenant alerts can fan out without dropping rows.
// FLOW: run-master-migrations -> up() -> ALTER TABLE admin_notifications ALTER COLUMN branch_id DROP NOT NULL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminNotificationFanoutAllowNullableBranchId1796600000106 implements MigrationInterface {
  name = 'SuperadminNotificationFanoutAllowNullableBranchId1796600000106';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE public.admin_notifications ALTER COLUMN branch_id DROP NOT NULL`);
  }

  public async down(q: QueryRunner): Promise<void> {
    const nullRows = (await q.query(
      `SELECT COUNT(*)::int AS cnt FROM public.admin_notifications WHERE branch_id IS NULL`,
    )) as Array<{ cnt: number }>;
    const count = Number(nullRows[0]?.cnt ?? 0);
    if (count > 0) {
      throw new Error(`Cannot restore NOT NULL on admin_notifications.branch_id while ${count} NULL rows exist`);
    }
    await q.query(`ALTER TABLE public.admin_notifications ALTER COLUMN branch_id SET NOT NULL`);
  }
}
