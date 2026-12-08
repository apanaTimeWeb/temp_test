// RESPONSIBILITY: Identity-owned revision-guarded administrative display-name mutation.
import { databaseName, invariant, uuid } from '@/core/database/database-policy.js';
import type { PermissionTransaction } from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
const invalid = 'IDENTITY.ADMIN_PROFILE.INVALID';
export function snapshotAdminDisplayName(value: unknown): string {
  invariant(typeof value === 'string' && value.length <= 120 && value.trim().length >= 2 && !/[\x00-\x1f\x7f]/.test(value), invalid);
  return value.trim();
}
export class CoreIdentityAdminProfileWriteRepository {
  constructor(private readonly db: string) { invariant(databaseName(db), invalid); }
  async rename(tx: PermissionTransaction, id: string, revision: number, input: unknown) {
    invariant(uuid(id) && Number.isInteger(revision) && revision >= 0 && revision < 2147483647, invalid);
    const target = id.toLowerCase(), name = snapshotAdminDisplayName(input);
    const active = () => invariant(tx.queryRunner?.isTransactionActive === true, 'IDENTITY.ADMIN_PROFILE.TRANSACTION_REQUIRED');
    active(); const db = await tx.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation"); active();
    invariant(Array.isArray(db) && db.length === 1 && db[0]?.name === this.db && db[0]?.read_only === 'off' && db[0]?.isolation === 'read committed', 'IDENTITY.ADMIN_PROFILE.DATABASE_MISMATCH');
    const rows = await tx.query("WITH changed AS (UPDATE public.users SET display_name=$2,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid AND revision=$3 AND deleted_at IS NULL AND current_database()=$4 RETURNING id::text AS id,revision,display_name) SELECT * FROM changed", [target,name,revision,this.db]); active();
    invariant(Array.isArray(rows) && rows.length === 1 && rows[0]?.id === target && rows[0]?.revision === revision+1 && rows[0]?.display_name === name, 'IDENTITY.ADMIN_PROFILE.CONFLICT');
    return Object.freeze({id:target,revision:revision+1});
  }
}
