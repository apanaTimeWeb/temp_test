// RESPONSIBILITY: Read persisted role permissions and scoped user assignments from MASTER_DB.
import { databaseName, invariant, uuid } from '@/core/database/database-policy.js';
import type { PermissionTransaction } from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
const invalid = 'AUTH.GRANT_READ.INVALID';
function own(row: unknown, key: string): unknown {
  const d = row && typeof row === 'object' ? Object.getOwnPropertyDescriptor(row, key) : undefined;
  invariant(d && 'value' in d, invalid); return d.value;
}
function bounded(page: number, size: number) {
  invariant(Number.isSafeInteger(page) && page >= 1 && page <= 10000 && Number.isSafeInteger(size) && size >= 1 && size <= 100, invalid);
}
function active(tx: PermissionTransaction) { invariant(tx.queryRunner?.isTransactionActive === true, 'AUTH.GRANT_READ.TRANSACTION_REQUIRED'); }
function key(v: unknown): v is string { return typeof v === 'string' && v.length > 0 && v.length <= 256; }
function pageResult<T>(items: T[], page: number, pageSize: number) {
  return Object.freeze({ page, pageSize, hasNext: items.length > pageSize, items: Object.freeze(items.slice(0, pageSize)) });
}
export class CoreAuthorizationGrantReadRepository {
  constructor(private readonly master: string) { invariant(databaseName(master), invalid); }
  private async verify(tx: PermissionTransaction) {
    active(tx); const rows = await tx.query('SELECT current_database() AS name'); active(tx);
    invariant(Array.isArray(rows) && rows.length === 1 && own(rows[0], 'name') === this.master, 'AUTH.GRANT_READ.DATABASE_MISMATCH');
  }
  // Null means no live role. Empty items means the requested catalogue page is empty.
  async matrix(tx: PermissionTransaction, roleId: string, page: number, pageSize: number) {
    invariant(uuid(roleId), invalid); bounded(page, pageSize); await this.verify(tx);
    const rows = await tx.query(`SELECT r.id::text AS owner_id, p.id::text AS permission_id, p.permission_key, p.module_key, p.action_key,
CASE WHEN p.id IS NULL THEN NULL ELSE EXISTS (SELECT 1 FROM public.permission_role_assignments a WHERE a.role_id=r.id AND a.permission_id=p.id AND a.deleted_at IS NULL) END AS granted
FROM public.roles r LEFT JOIN LATERAL (SELECT id,permission_key,module_key,action_key FROM public.permissions WHERE deleted_at IS NULL ORDER BY id LIMIT $3 OFFSET $4) p ON TRUE
WHERE r.id=$1::uuid AND r.deleted_at IS NULL AND current_database()=$2 ORDER BY p.id`, [roleId, this.master, pageSize + 1, (page - 1) * pageSize]);
    active(tx); invariant(Array.isArray(rows) && rows.length <= pageSize + 1, invalid); if (!rows.length) return null;
    const items = [];
    for (const row of rows) {
      const owner = own(row,'owner_id'), id = own(row,'permission_id'), permissionKey = own(row,'permission_key'), moduleKey = own(row,'module_key'), actionKey = own(row,'action_key'), granted = own(row,'granted');
      invariant(uuid(owner) && owner.toLowerCase() === roleId.toLowerCase(), invalid);
      if (id === null) { invariant(rows.length === 1 && permissionKey === null && moduleKey === null && actionKey === null && granted === null, invalid); continue; }
      invariant(uuid(id) && key(permissionKey) && key(moduleKey) && key(actionKey) && typeof granted === 'boolean', invalid);
      items.push(Object.freeze({ id, permissionKey, moduleKey, actionKey, granted }));
    }
    invariant(new Set(items.map(i => i.id)).size === items.length && new Set(items.map(i => i.permissionKey)).size === items.length, invalid);
    return pageResult(items, page, pageSize);
  }
  // Only non-deleted, non-expired persisted assignments; not an effective-access decision.
  async assignments(tx: PermissionTransaction, userId: string, page: number, pageSize: number) {
    invariant(uuid(userId), invalid); bounded(page, pageSize); await this.verify(tx);
    const rows = await tx.query(`SELECT u.id::text AS owner_id,a.id::text AS assignment_id,a.role_id::text AS role_id,a.role_name,a.role_scope,a.library_id::text AS library_id,a.branch_ref_id::text AS branch_ref_id,a.expires_at
FROM public.users u LEFT JOIN LATERAL (SELECT x.id,x.role_id,r.name AS role_name,r.scope AS role_scope,x.library_id,x.branch_ref_id,x.expires_at FROM public.role_user_assignments x JOIN public.roles r ON r.id=x.role_id AND r.deleted_at IS NULL WHERE x.user_id=u.id AND x.deleted_at IS NULL AND (x.expires_at IS NULL OR x.expires_at>clock_timestamp()) ORDER BY x.id LIMIT $3 OFFSET $4) a ON TRUE
WHERE u.id=$1::uuid AND u.deleted_at IS NULL AND current_database()=$2 ORDER BY a.id`, [userId, this.master, pageSize + 1, (page - 1) * pageSize]);
    active(tx); invariant(Array.isArray(rows) && rows.length <= pageSize + 1, invalid); if (!rows.length) return null;
    const items = [];
    for (const row of rows) {
      const owner=own(row,'owner_id'), id=own(row,'assignment_id'), roleId=own(row,'role_id'), roleName=own(row,'role_name'), roleScope=own(row,'role_scope'), libraryId=own(row,'library_id'), branchRefId=own(row,'branch_ref_id'), expiry=own(row,'expires_at');
      invariant(uuid(owner) && owner.toLowerCase() === userId.toLowerCase(), invalid);
      if (id === null) { invariant(rows.length === 1 && [roleId,roleName,roleScope,libraryId,branchRefId,expiry].every(v=>v===null), invalid); continue; }
      invariant(uuid(id) && uuid(roleId) && key(roleName) && (roleScope===null || key(roleScope)) && (libraryId===null || uuid(libraryId)) && (branchRefId===null || uuid(branchRefId)) && (branchRefId===null || libraryId!==null), invalid);
      invariant(expiry===null || (expiry instanceof Date && Number.isFinite(expiry.getTime())), invalid);
      items.push(Object.freeze({id,roleId,roleName,roleScope,libraryId,branchRefId,expiresAt:expiry===null?null:expiry.toISOString()}));
    }
    invariant(new Set(items.map(i=>i.id)).size===items.length, invalid); return pageResult(items,page,pageSize);
  }
  // Read-only audited check for active non-revoked, non-expired time-limited support leases.
  async hasActiveSupportAccessGrant(
    tx: PermissionTransaction,
    granteeUserId: string,
    libraryId: string,
    scopeKey: 'support.diagnostics:read' | 'support.troubleshooting:write',
  ): Promise<boolean> {
    invariant(uuid(granteeUserId) && uuid(libraryId), invalid);
    await this.verify(tx);
    const rows = await tx.query(
      `SELECT 1 AS ok FROM public.support_access_grants
        WHERE grantee_user_id = $1::uuid AND library_id = $2::uuid AND scope_key = $3
          AND revoked_at IS NULL AND expires_at > clock_timestamp() AND current_database() = $4 LIMIT 1`,
      [granteeUserId, libraryId, scopeKey, this.master],
    );
    active(tx);
    return Array.isArray(rows) && rows.length > 0;
  }
}
