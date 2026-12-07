// RESPONSIBILITY: Validate the shared database budget and timing policy; no driver defaults.
export interface DatabasePolicy {
  masterDatabase: string; schemaVersion: string; totalConnections: number;
  masterPool: number; tenantPool: number; maxTenantPools: number;
  acquireMs: number; idleMs: number; statementMs: number; transactionMs: number;
}
export class DatabaseBoundaryError extends Error {
  constructor(readonly code: string) { super(code); this.name = 'DatabaseBoundaryError'; }
}
export function invariant(ok: unknown, code: string): asserts ok {
  if (!ok) throw new DatabaseBoundaryError(code);
}
export function uuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
export function databaseName(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z][a-z0-9_]{0,62}$/.test(value);
}
export function validatePolicy(input: DatabasePolicy): Readonly<DatabasePolicy> {
  // Validate the exact scalar snapshot that will be used by the router and driver.
  invariant(input !== null && typeof input === 'object', 'DATABASE.CONFIG.INVALID');
  const p: DatabasePolicy = {
    masterDatabase: input.masterDatabase, schemaVersion: input.schemaVersion,
    totalConnections: input.totalConnections, masterPool: input.masterPool,
    tenantPool: input.tenantPool, maxTenantPools: input.maxTenantPools,
    acquireMs: input.acquireMs, idleMs: input.idleMs, statementMs: input.statementMs, transactionMs: input.transactionMs
  };
  invariant(databaseName(p.masterDatabase) && typeof p.schemaVersion === 'string' && p.schemaVersion.trim().length > 0, 'DATABASE.CONFIG.INVALID');
  for (const n of [p.totalConnections,p.masterPool,p.tenantPool,p.maxTenantPools,p.acquireMs,p.idleMs,p.statementMs,p.transactionMs]) {
    invariant(Number.isSafeInteger(n) && n > 0, 'DATABASE.CONFIG.INVALID');
  }
  invariant(p.masterPool <= p.totalConnections && p.maxTenantPools <= Math.floor((p.totalConnections-p.masterPool)/p.tenantPool), 'DATABASE.CONFIG.BUDGET_EXCEEDED');
  invariant(p.statementMs <= p.transactionMs, 'DATABASE.CONFIG.TIMEOUT_ORDER');
  return Object.freeze(p);
}
