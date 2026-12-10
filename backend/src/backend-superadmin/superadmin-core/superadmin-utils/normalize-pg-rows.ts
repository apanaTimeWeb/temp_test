// RESPONSIBILITY: Unwrap TypeORM 1.x PostgreSQL query results for UPDATE/DELETE ... RETURNING statements.
// FLOW: callers in superadmin-core -> normalize-pg-rows.ts

/**
 * TypeORM 1.1.3 pg driver returns `[rows, affectedCount]` for UPDATE/DELETE queries
 * and `rows` for SELECT/INSERT queries. This helper normalizes both shapes to `T[]`.
 */
export function extractReturningRows<T>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  if (raw.length === 2 && Array.isArray(raw[0]) && typeof raw[1] === 'number') {
    return raw[0] as T[];
  }
  return raw as T[];
}
