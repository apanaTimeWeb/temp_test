// RESPONSIBILITY: Read authoritative platform permission evidence from the existing MASTER_DB schema.
// No JWT verification, role seeding, tenant fallback or grant decision in this repository.
import { databaseName, invariant, uuid } from '@/core/database/database-policy.js';
export interface PermissionTransaction {
  readonly queryRunner?: { readonly isTransactionActive: boolean } | null;
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}
export interface PlatformPermissionCriteria {
  readonly actorId: string; readonly sessionId: string; readonly permissionKey: string;
  readonly activeUserStatus: string; readonly activeSessionStatus: string; readonly platformRoleScope: string;
}
export interface PlatformPermissionEvidence { readonly roleId: string; readonly assignmentId: string; readonly permissionId: string; }
const validKey = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(v);
const err = 'AUTH.PLATFORM.EVIDENCE_INVALID';
function own(value: unknown, name: string): unknown {
  const d = value && typeof value === 'object' ? Object.getOwnPropertyDescriptor(value, name) : undefined;
  invariant(d && 'value' in d, err); return d.value;
}
export class CorePlatformPermissionEvidenceRepository {
  constructor(private readonly masterDatabase: string) { invariant(databaseName(masterDatabase), 'AUTH.PLATFORM.DATABASE_INVALID'); }
  // Lock exact grant, user and session rows for mutation policy checks. Caller owns transaction lifetime.
  async find(transaction: PermissionTransaction, input: PlatformPermissionCriteria, lock: boolean): Promise<Readonly<PlatformPermissionEvidence> | null> {
    const actor = own(input, 'actorId'), session = own(input, 'sessionId'), permission = own(input, 'permissionKey');
    const userStatus = own(input, 'activeUserStatus'), sessionStatus = own(input, 'activeSessionStatus'), roleScope = own(input, 'platformRoleScope');
    invariant(uuid(actor) && uuid(session) && validKey(permission) && validKey(userStatus) && validKey(sessionStatus) && validKey(roleScope) && typeof lock === 'boolean', err);
    invariant(transaction.queryRunner?.isTransactionActive === true, 'AUTH.PLATFORM.TRANSACTION_REQUIRED');
    const identity = await transaction.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only");
    invariant(Array.isArray(identity) && identity.length === 1 && own(identity[0], 'name') === this.masterDatabase, 'AUTH.PLATFORM.DATABASE_MISMATCH');
    const mode = own(identity[0], 'read_only');
    invariant(mode === 'on' || mode === 'off', err);
    invariant(!lock || mode === 'off', 'AUTH.PLATFORM.WRITE_TRANSACTION_REQUIRED');
    invariant(transaction.queryRunner?.isTransactionActive === true, 'AUTH.PLATFORM.TRANSACTION_REQUIRED');
    const sql = `SELECT r.id::text AS role_id,a.id::text AS assignment_id,p.id::text AS permission_id
FROM public.users u JOIN public.user_sessions s ON s.user_id=u.id
JOIN public.role_user_assignments a ON a.user_id=u.id JOIN public.roles r ON r.id=a.role_id
JOIN public.permission_role_assignments pa ON pa.role_id=r.id JOIN public.permissions p ON p.id=pa.permission_id
WHERE u.id=$1::uuid AND s.id=$2::uuid AND p.permission_key=$3 AND u.status=$4 AND s.status=$5 AND r.scope=$6
AND u.deleted_at IS NULL AND s.deleted_at IS NULL AND a.deleted_at IS NULL AND r.deleted_at IS NULL AND pa.deleted_at IS NULL AND p.deleted_at IS NULL
AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp() AND (a.expires_at IS NULL OR a.expires_at>clock_timestamp())
AND a.library_id IS NULL AND a.branch_ref_id IS NULL AND current_database()=$7
ORDER BY r.id,a.id,p.id LIMIT 1${lock ? ' FOR SHARE OF u,s,a,r,pa,p' : ''}`;
    const rows = await transaction.query(sql, [actor, session, permission, userStatus, sessionStatus, roleScope, this.masterDatabase]);
    invariant(transaction.queryRunner?.isTransactionActive === true, 'AUTH.PLATFORM.TRANSACTION_REQUIRED');
    invariant(Array.isArray(rows) && rows.length <= 1, err);
    if (rows.length === 0) return null;
    const row = own(rows, '0'), roleId = own(row, 'role_id'), assignmentId = own(row, 'assignment_id'), permissionId = own(row, 'permission_id');
    invariant(uuid(roleId) && uuid(assignmentId) && uuid(permissionId), err);
    return Object.freeze({roleId, assignmentId, permissionId});
  }
}
