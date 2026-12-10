// RESPONSIBILITY: Authorization-owned non-system role description mutation; no privilege or scope change.
import { databaseName, invariant, uuid } from '@/core/database/database-policy.js';
import type { PermissionTransaction } from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
const invalid = 'AUTH.ROLE_DESCRIPTION.INVALID';
export function snapshotRoleDescription(value: unknown): string {
  invariant(typeof value === 'string' && value.length <= 1000 && !/[\x00-\x1f\x7f]/.test(value), invalid); return value.trim();
}
export class CoreAuthorizationRoleDescriptionWriteRepository {
  constructor(private readonly db: string) { invariant(databaseName(db), invalid); }
  async replace(tx: PermissionTransaction, id: string, revision: number, input: unknown) {
    invariant(uuid(id) && Number.isInteger(revision) && revision >= 0 && revision < 2147483647, invalid);
    const target=id.toLowerCase(), description=snapshotRoleDescription(input);
    const active=()=>invariant(tx.queryRunner?.isTransactionActive===true,'AUTH.ROLE_DESCRIPTION.TRANSACTION_REQUIRED');
    active(); const db=await tx.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation"); active();
    invariant(Array.isArray(db)&&db.length===1&&db[0]?.name===this.db&&db[0]?.read_only==='off'&&db[0]?.isolation==='read committed','AUTH.ROLE_DESCRIPTION.DATABASE_MISMATCH');
    const rows=await tx.query("WITH changed AS (UPDATE public.roles SET description=$2,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid AND revision=$3 AND deleted_at IS NULL AND is_system_role IS FALSE AND current_database()=$4 RETURNING id::text AS id,revision,description) SELECT * FROM changed",[target,description,revision,this.db]); active();
    invariant(Array.isArray(rows)&&rows.length===1&&rows[0]?.id===target&&rows[0]?.revision===revision+1&&rows[0]?.description===description,'AUTH.ROLE_DESCRIPTION.CONFLICT');
    return Object.freeze({id:target,revision:revision+1});
  }
}
