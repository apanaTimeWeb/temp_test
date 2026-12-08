// RESPONSIBILITY: Central internal-command policy over verified host identity and authoritative permission evidence.
// A host must bind a genuine JWT verifier and approved permission registry; no route is activated here.
import { invariant, uuid } from '@/core/database/database-policy.js';
import { CorePlatformPermissionEvidenceRepository, type PermissionTransaction, type PlatformPermissionCriteria } from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
export interface VerifiedPlatformIdentity { readonly actorId: string; readonly sessionId: string; readonly expiresAtMs: number; }
export interface VerifiedPlatformIdentityPort { verifyAccessToken(token: string): Promise<unknown>; }
export interface PlatformPolicyConfiguration {
  readonly activeUserStatus: string; readonly activeSessionStatus: string; readonly platformRoleScope: string;
  readonly permissions: readonly string[];
}
const validKey = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(v);
const err = 'AUTH.PLATFORM.POLICY_INVALID';
function own(value: unknown, name: string): unknown {
  const d = value && typeof value === 'object' ? Object.getOwnPropertyDescriptor(value, name) : undefined;
  invariant(d && 'value' in d, err); return d.value;
}
export class CorePlatformCommandPolicyService {
  private readonly statuses: Pick<PlatformPermissionCriteria,'activeUserStatus'|'activeSessionStatus'|'platformRoleScope'>;
  private readonly permissions: ReadonlySet<string>;
  constructor(private readonly identity: VerifiedPlatformIdentityPort, private readonly repository: Pick<CorePlatformPermissionEvidenceRepository,'find'>, config: PlatformPolicyConfiguration) {
    const user = own(config,'activeUserStatus'), session = own(config,'activeSessionStatus'), scope = own(config,'platformRoleScope'), permissions = own(config,'permissions');
    invariant(validKey(user) && validKey(session) && validKey(scope) && Array.isArray(permissions) && permissions.length > 0 && permissions.length <= 4096, err);
    const copy = Array.from({length:permissions.length},(_,i)=>own(permissions,String(i)));
    invariant(copy.every(validKey) && new Set(copy).size === copy.length, err);
    this.statuses = Object.freeze({activeUserStatus:user,activeSessionStatus:session,platformRoleScope:scope});
    this.permissions = new Set(copy);
  }
  // Token and permission are selected at a trusted command boundary, never from body role claims.
  async authorize(transaction: PermissionTransaction, token: unknown, permissionKey: unknown, lock: boolean) {
    invariant(transaction.queryRunner?.isTransactionActive === true, 'AUTH.PLATFORM.TRANSACTION_REQUIRED');
    invariant(typeof token === 'string' && token.length > 0 && token.length <= 16384 && validKey(permissionKey) && this.permissions.has(permissionKey) && typeof lock === 'boolean', 'AUTH.PLATFORM.FORBIDDEN');
    const verified = await this.identity.verifyAccessToken(token);
    const actorId = own(verified,'actorId'), sessionId = own(verified,'sessionId'), expiresAtMs = own(verified,'expiresAtMs');
    invariant(uuid(actorId) && uuid(sessionId) && typeof expiresAtMs === 'number' && Number.isSafeInteger(expiresAtMs) && expiresAtMs > Date.now(), 'AUTH.PLATFORM.SESSION_INVALID');
    invariant(transaction.queryRunner?.isTransactionActive === true, 'AUTH.PLATFORM.TRANSACTION_REQUIRED');
    const evidence = await this.repository.find(transaction, Object.freeze({actorId,sessionId,permissionKey,...this.statuses}), lock);
    invariant(transaction.queryRunner?.isTransactionActive === true, 'AUTH.PLATFORM.TRANSACTION_REQUIRED');
    invariant(expiresAtMs > Date.now() && evidence !== null, 'AUTH.PLATFORM.FORBIDDEN');
    return Object.freeze({actorId,sessionId,permissionKey,expiresAtMs,evidence});
  }
}
