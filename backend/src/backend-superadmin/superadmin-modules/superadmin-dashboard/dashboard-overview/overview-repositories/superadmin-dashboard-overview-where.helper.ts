// RESPONSIBILITY: Build parameterized SQL WHERE clauses per dashboard table from validated filter criteria (Rule 75 <= 120L).
// FLOW: SuperadminDashboardOverviewReadRepository -> superadmin-dashboard-overview-where.helper.ts

import type { DashboardFilterCriteria } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview-types.js';

export interface SqlClause { readonly andSql: string; readonly params: unknown[]; }
interface ScopeOpts { readonly skipLib?: boolean; readonly skipPlan?: boolean; readonly skipBranch?: boolean; readonly skipStatus?: boolean; }

class ClauseBuilder {
  readonly parts: string[] = [];
  readonly params: unknown[] = [];
  push(value: unknown): string {
    this.params.push(value);
    return `$${this.params.length}`;
  }
  addDateRange(expr: string, c: DashboardFilterCriteria): this {
    if (c.sinceDate) this.parts.push(`${expr} >= ${this.push(c.sinceDate.toISOString())}::timestamptz`);
    if (c.untilDate) this.parts.push(`${expr} < ${this.push(c.untilDate.toISOString())}::timestamptz`);
    return this;
  }
  addUuid(expr: string, val: string | null): this {
    if (val) this.parts.push(`${expr} = ${this.push(val)}::uuid`);
    return this;
  }
  build(): SqlClause {
    return { andSql: this.parts.length ? `AND ${this.parts.join(' AND ')}` : '', params: this.params };
  }
}

function libPreds(b: ClauseBuilder, c: DashboardFilterCriteria, opts: ScopeOpts = {}): string[] {
  const p: string[] = [];
  if (!opts.skipLib && c.libraryId) p.push(`l.id = ${b.push(c.libraryId)}::uuid`);
  if (!opts.skipStatus && c.status) {
    p.push(c.status === 'setup' || c.status === 'draft'
      ? `LOWER(COALESCE(l.status, '')) IN ('draft', 'setup', 'pending')`
      : `LOWER(COALESCE(l.status, '')) = ${b.push(c.status)}`);
  }
  if (!opts.skipBranch && c.branchId) {
    p.push(`EXISTS (SELECT 1 FROM public.branches bx WHERE bx.library_id = l.id AND bx.id = ${b.push(c.branchId)}::uuid AND bx.deleted_at IS NULL)`);
  }
  if (!opts.skipPlan && c.planId) {
    p.push(`EXISTS (SELECT 1 FROM public.superadmin_saas_subscriptions sx WHERE sx.library_id = l.id AND sx.plan_id = ${b.push(c.planId)}::uuid AND sx.deleted_at IS NULL AND sx.status IN ('TRIAL','ACTIVE','PAST_DUE','GRACE_PERIOD','SUSPENDED'))`);
  }
  return p;
}

/** Parameterized EXISTS scope for tables linked to public.libraries (zero duplicate preds). */
function libScopeSql(b: ClauseBuilder, c: DashboardFilterCriteria, col: string, opts: ScopeOpts = {}, isText = false): string {
  const p = libPreds(b, c, opts);
  if (!p.length) return '';
  const idExpr = isText ? `l.id::text = ${col}` : `l.id = ${col}`;
  return `EXISTS (SELECT 1 FROM public.libraries l WHERE l.deleted_at IS NULL AND ${idExpr} AND ${p.join(' AND ')})`;
}

/** Applies library scope when filtered, or excludes rows tied to soft-deleted libraries (preserves NULL platform rows). */
function addLibScope(b: ClauseBuilder, c: DashboardFilterCriteria, col: string, opts: ScopeOpts = {}, isText = false): void {
  const scoped = libScopeSql(b, c, col, opts, isText);
  if (scoped) b.parts.push(scoped);
  else {
    const idExpr = isText ? `ld.id::text = ${col}` : `ld.id = ${col}`;
    b.parts.push(`NOT EXISTS (SELECT 1 FROM public.libraries ld WHERE ld.deleted_at IS NOT NULL AND ${idExpr})`);
  }
}

export function buildLibraryClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('l.created_at', c);
  b.parts.push(...libPreds(b, c));
  return b.build();
}

export function buildBranchClause(c: DashboardFilterCriteria, includeStatus = true): SqlClause {
  const b = new ClauseBuilder().addDateRange('b.created_at', c).addUuid('b.library_id', c.libraryId).addUuid('b.id', c.branchId);
  addLibScope(b, c, 'b.library_id', { skipLib: true, skipBranch: true, skipStatus: !includeStatus });
  return b.build();
}

export function buildRoleAssignmentClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('rua.created_at', c);
  addLibScope(b, c, 'rua.library_id');
  if (c.branchId) b.parts.push(`(rua.branch_ref_id IS NULL OR rua.branch_ref_id = ${b.push(c.branchId)}::uuid)`);
  return b.build();
}

export function buildSubscriptionClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('s.created_at', c).addUuid('s.library_id', c.libraryId).addUuid('s.plan_id', c.planId);
  addLibScope(b, c, 's.library_id', { skipLib: true, skipPlan: true });
  return b.build();
}

export function buildSessionClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('COALESCE(started_at, created_at)', c);
  const scope = libScopeSql(b, c, 'rx.library_id');
  if (scope) b.parts.push(`EXISTS (SELECT 1 FROM public.role_user_assignments rx WHERE rx.user_id = user_sessions.user_id AND rx.deleted_at IS NULL AND ${scope})`);
  return b.build();
}

export function buildTicketClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('t.updated_at', c);
  addLibScope(b, c, 't.library_id', {}, true);
  return b.build();
}

export function buildLoginClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('ula.created_at', c);
  const scope = libScopeSql(b, c, 'rx.library_id');
  if (scope) b.parts.push(`EXISTS (SELECT 1 FROM public.role_user_assignments rx WHERE rx.user_id = u.id AND rx.deleted_at IS NULL AND ${scope})`);
  if (c.loginRole) b.parts.push(`LOWER(COALESCE(role_info.role_name, '')) = ${b.push(c.loginRole.toLowerCase())}`);
  return b.build();
}

export function buildAuditClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('a.occurred_at', c);
  addLibScope(b, c, 'a.library_id');
  return b.build();
}
