// RESPONSIBILITY: Build parameterized SQL WHERE clauses per dashboard table from validated filter criteria (Rule 75 <= 120L).
// FLOW: SuperadminDashboardOverviewReadRepository -> superadmin-dashboard-overview-where.helper.ts

import type { DashboardFilterCriteria } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview-types.js';

export interface SqlClause {
  readonly andSql: string;
  readonly params: unknown[];
}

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
  addStatus(expr: string, status: string | null): this {
    if (!status) return this;
    if (status === 'setup' || status === 'draft') {
      this.parts.push(`LOWER(COALESCE(${expr}, '')) IN ('draft', 'setup', 'pending')`);
    } else {
      this.parts.push(`LOWER(COALESCE(${expr}, '')) = ${this.push(status)}`);
    }
    return this;
  }
  build(): SqlClause {
    return { andSql: this.parts.length ? `AND ${this.parts.join(' AND ')}` : '', params: this.params };
  }
}

export function buildLibraryClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('l.created_at', c).addUuid('l.id', c.libraryId).addStatus('l.status', c.status);
  if (c.branchId) {
    const p = b.push(c.branchId);
    b.parts.push(`EXISTS (SELECT 1 FROM public.branches bx WHERE bx.library_id = l.id AND bx.id = ${p}::uuid AND bx.deleted_at IS NULL)`);
  }
  if (c.planId) {
    const p = b.push(c.planId);
    b.parts.push(`EXISTS (SELECT 1 FROM public.superadmin_saas_subscriptions sx WHERE sx.library_id = l.id AND sx.plan_id = ${p}::uuid AND sx.deleted_at IS NULL AND sx.status IN ('TRIAL','ACTIVE','PAST_DUE','GRACE_PERIOD','SUSPENDED'))`);
  }
  return b.build();
}

export function buildBranchClause(c: DashboardFilterCriteria, includeStatus = true): SqlClause {
  const b = new ClauseBuilder().addDateRange('b.created_at', c).addUuid('b.library_id', c.libraryId).addUuid('b.id', c.branchId);
  if (includeStatus) b.addStatus('b.status', c.status);
  if (c.planId) {
    const p = b.push(c.planId);
    b.parts.push(`EXISTS (SELECT 1 FROM public.superadmin_saas_subscriptions sx WHERE sx.library_id = b.library_id AND sx.plan_id = ${p}::uuid AND sx.deleted_at IS NULL AND sx.status IN ('TRIAL','ACTIVE','PAST_DUE','GRACE_PERIOD','SUSPENDED'))`);
  }
  return b.build();
}

export function buildRoleAssignmentClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('rua.created_at', c).addUuid('rua.library_id', c.libraryId);
  if (c.branchId) b.parts.push(`(rua.branch_ref_id IS NULL OR rua.branch_ref_id = ${b.push(c.branchId)}::uuid)`);
  return b.build();
}

export function buildSubscriptionClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('s.created_at', c).addUuid('s.library_id', c.libraryId).addUuid('s.plan_id', c.planId);
  if (c.status === 'setup' || c.status === 'draft') {
    b.parts.push(`UPPER(s.status) IN ('DRAFT', 'TRIAL')`);
  } else if (c.status === 'inactive') {
    b.parts.push(`UPPER(s.status) IN ('CANCELLED', 'EXPIRED')`);
  } else if (c.status) {
    b.parts.push(`LOWER(s.status) = ${b.push(c.status)}`);
  }
  return b.build();
}

export function buildSessionClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('COALESCE(started_at, created_at)', c);
  if (c.libraryId) {
    const p = b.push(c.libraryId);
    b.parts.push(`EXISTS (SELECT 1 FROM public.role_user_assignments rx WHERE rx.user_id = user_sessions.user_id AND rx.library_id = ${p}::uuid AND rx.deleted_at IS NULL)`);
  }
  return b.build();
}

export function buildTicketClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('t.updated_at', c);
  if (c.libraryId) b.parts.push(`t.library_id::text = ${b.push(c.libraryId)}`);
  return b.build();
}

export function buildLoginClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('ula.created_at', c);
  if (c.libraryId) {
    const p = b.push(c.libraryId);
    b.parts.push(`EXISTS (SELECT 1 FROM public.role_user_assignments rx WHERE rx.user_id = u.id AND rx.library_id = ${p}::uuid AND rx.deleted_at IS NULL)`);
  }
  return b.build();
}

export function buildAuditClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('a.occurred_at', c);
  if (c.libraryId) b.addUuid('a.library_id', c.libraryId);
  return b.build();
}

export function buildQuotaClause(c: DashboardFilterCriteria): SqlClause {
  const b = new ClauseBuilder().addDateRange('COALESCE(requested_at, submitted_at, updated_at)', c);
  if (c.libraryId) b.parts.push(`library_id::text = ${b.push(c.libraryId)}`);
  return b.build();
}
