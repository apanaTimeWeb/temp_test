// RESPONSIBILITY: Append reviewed MASTER_DB change evidence within the caller's active transaction.
// Not an authentication, authorization, retention or tenant-local audit implementation.
import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { databaseName, invariant, uuid } from '@/core/database/database-policy.js';
import { compileAuditProjection, type AuditProjectionPolicy } from '@/core/audit/domain/core-audit-projection.domain.js';
export interface AuditTransaction {
  readonly queryRunner?: { readonly isTransactionActive: boolean } | null;
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}
export interface AuditChange {
  readonly actorId: string; readonly actorRole: string; readonly operation: string;
  readonly resourceType: string; readonly resourceId: string; readonly requestId: string;
  readonly libraryId: string | null; readonly ipAddress: string | null;
  readonly oldValue: unknown; readonly newValue: unknown;
}
const key = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z][A-Za-z0-9_.-]{0,95}$/.test(v);
function own(value: unknown, field: string): unknown {
  const d = value && typeof value === 'object' ? Object.getOwnPropertyDescriptor(value, field) : undefined;
  invariant(d && 'value' in d, 'AUDIT.CHANGE.INVALID');
  return d.value;
}
export class CoreAuditAppendRepository {
  private readonly project: ReturnType<typeof compileAuditProjection>;
  constructor(private readonly masterDatabase: string, policy: AuditProjectionPolicy) {
    invariant(databaseName(masterDatabase), 'AUDIT.DATABASE.INVALID');
    this.project = compileAuditProjection(policy);
  }
  async append(transaction: AuditTransaction, change: AuditChange): Promise<string> {
    invariant(transaction.queryRunner?.isTransactionActive === true, 'AUDIT.TRANSACTION.REQUIRED');
    const actorId = own(change, 'actorId'), actorRole = own(change, 'actorRole'), operation = own(change, 'operation');
    const resourceType = own(change, 'resourceType'), resourceId = own(change, 'resourceId'), requestId = own(change, 'requestId');
    const libraryId = own(change, 'libraryId'), ipAddress = own(change, 'ipAddress');
    invariant(uuid(actorId) && (uuid(actorRole) || key(actorRole)) && key(operation) && key(resourceType) && uuid(resourceId) && uuid(requestId) && (libraryId === null || uuid(libraryId)) && (ipAddress === null || (typeof ipAddress === 'string' && isIP(ipAddress) !== 0 && !ipAddress.includes('%'))), 'AUDIT.CHANGE.INVALID');
    const oldValue = this.project(own(change, 'oldValue')), newValue = this.project(own(change, 'newValue'));
    invariant(oldValue !== null || newValue !== null, 'AUDIT.CHANGE.INVALID');
    // Capture the exact redacted JSON before awaiting anything; never serialize the original record.
    const id = randomUUID();
    const params = [id, actorId, actorRole, operation, resourceType, resourceId, requestId, libraryId, ipAddress, oldValue === null ? null : JSON.stringify(oldValue), newValue === null ? null : JSON.stringify(newValue), this.masterDatabase];
    const identity = await transaction.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only");
    invariant(Array.isArray(identity) && identity.length === 1 && own(identity[0], 'name') === this.masterDatabase && own(identity[0], 'read_only') === 'off', 'AUDIT.DATABASE.MISMATCH');
    invariant(transaction.queryRunner?.isTransactionActive === true, 'AUDIT.TRANSACTION.REQUIRED');
    const rows = await transaction.query("WITH written AS (INSERT INTO public.audit_logs (id,actor_id,actor_role,operation,resource_type,resource_id,request_id,library_id,ip_address,old_value,new_value,occurred_at,outcome) SELECT $1::uuid,$2::uuid,$3::text,$4::text,$5::text,$6::text,$7::uuid,$8::uuid,$9::inet,$10::jsonb,$11::jsonb,CURRENT_TIMESTAMP,'SUCCESS' WHERE current_database()=$12 AND current_setting('transaction_read_only',true)='off' RETURNING id) SELECT id::text AS id FROM written", params);
    invariant(transaction.queryRunner?.isTransactionActive === true, 'AUDIT.TRANSACTION.REQUIRED');
    invariant(Array.isArray(rows) && rows.length === 1 && own(rows[0], 'id') === id, 'AUDIT.RECEIPT.INVALID');
    return id;
  }
}
