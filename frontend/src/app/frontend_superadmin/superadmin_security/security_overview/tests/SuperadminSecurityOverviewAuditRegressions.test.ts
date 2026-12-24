// RESPONSIBILITY: Regression tests locking audit fixes for superadmin_security/security_overview.
// FLOW: Vitest -> source & contract assertions -> prevents re-introduction of audited defects.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_superadmin/superadmin_security/security_overview/config/superadmin_security_overview.url_config';
import { SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_overview/api/superadmin_security_overview.query_keys';

const ROOT = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_security/security_overview');

describe('security_overview audit regressions', () => {
  it('enforces Rule 11 strictly 2 exports in url_config and leaf-local envelope/scope helpers', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'SUPERADMIN_SECURITY_OVERVIEW_API',
      'SUPERADMIN_SECURITY_OVERVIEW_ROUTES',
    ]);
    const loading = readFileSync(resolve(ROOT, 'loading.tsx'), 'utf8');
    const overviewHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityOverview.ts'), 'utf8');
    const govHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityGovernance.ts'), 'utf8');
    const probeHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityIsolationProbe.ts'), 'utf8');

    expect(loading).not.toContain('SuperadminLoader');
    expect(overviewHook).not.toContain('extractSuperadminArray');
    expect(govHook).not.toContain('extractSuperadminArray');
    expect(probeHook).not.toContain('extractSuperadminArray');
    expect(overviewHook).toContain('useQuery');
    expect(overviewHook).toContain('threatSearch.trim()), 300)');
    expect(overviewHook.split('\n').length).toBeLessThanOrEqual(150);
    expect(SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.scopedPosture('tenant-a')).toEqual([
      'superadmin',
      'superadmin_security',
      'security_overview',
      'tenant-a',
      'posture',
    ]);
  });

  it('uses intent-scoped retry-safe idempotency keys and semantic/motion-safe UI classes', () => {
    const govHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityGovernance.ts'), 'utf8');
    const probeHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityIsolationProbe.ts'), 'utf8');
    const notFound = readFileSync(resolve(ROOT, 'not-found.tsx'), 'utf8');
    const fallback = readFileSync(resolve(ROOT, 'components/SuperadminSecurityOverviewErrorFallback.tsx'), 'utf8');
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminSecurityOverviewPageClient.tsx'), 'utf8');

    expect(govHook).toContain('idempotencyIntentRef');
    expect(govHook).toContain('idempotencyIntentRef.current.sig !== sig');
    expect(probeHook).toContain('idempotencyIntentRef');
    expect(probeHook).toContain('idempotencyIntentRef.current.sig !== sig');
    expect(pageClient).toContain('SuperadminSecurityOverviewSectionBoundary');
    expect(notFound).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(notFound).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
    expect(fallback).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(fallback).not.toMatch(/\btext-danger(?!-text)\b/);

    const overviewHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityOverview.ts'), 'utf8');
    const confirmHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityOverviewConfirm.ts'), 'utf8');
    const govCard = readFileSync(resolve(ROOT, 'components/SuperadminSecurityOverviewGovernanceCard.tsx'), 'utf8');
    const exportUtil = readFileSync(resolve(ROOT, 'utils/SuperadminSecurityOverviewExport.ts'), 'utf8');

    for (const src of [overviewHook, govHook, probeHook]) {
      expect(src).not.toContain('res.message');
      expect(src).not.toContain('.error.message');
    }
    expect(pageClient).not.toContain('{errorMessage}');
    expect(exportUtil).toContain('/^[=+\\-@\\t\\r]/');
    expect(confirmHook).not.toMatch(/(?<![-\w])text-(?:primary|secondary|danger)(?![-\w])/);
    expect(govCard).not.toMatch(/(?<![-\w])text-primary(?![-\w])/);
    expect(notFound).toContain('min-h-11');
  });

  it('replaces dynamic sa-w-* and undefined border/shadow tokens, adds id/name and min-h-11, and delays CSV revokeObjectURL', () => {
    const tokenFiles = [
      'components/SuperadminSecurityOverviewComplianceCard.tsx',
      'components/SuperadminSecurityOverviewGovernanceCard.tsx',
      'components/SuperadminSecurityOverviewMetricsGrid.tsx',
      'components/SuperadminSecurityOverviewPageClient.tsx',
      'components/SuperadminSecurityOverviewSectionBoundary.tsx',
      'components/SuperadminSecurityOverviewTenantIsolationCard.tsx',
      'components/SuperadminSecurityOverviewThreatEventsTable.tsx',
    ];
    for (const rel of tokenFiles) {
      const content = readFileSync(resolve(ROOT, rel), 'utf8');
      expect(content).not.toMatch(/\bborder-(?:danger|success|warning|info)-border\b/);
      expect(content).not.toContain('shadow-card');
    }
    const grid = readFileSync(resolve(ROOT, 'components/SuperadminSecurityOverviewMetricsGrid.tsx'), 'utf8');
    const gov = readFileSync(resolve(ROOT, 'components/SuperadminSecurityOverviewGovernanceCard.tsx'), 'utf8');
    const iso = readFileSync(resolve(ROOT, 'components/SuperadminSecurityOverviewTenantIsolationCard.tsx'), 'utf8');
    const table = readFileSync(resolve(ROOT, 'components/SuperadminSecurityOverviewThreatEventsTable.tsx'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityOverview.ts'), 'utf8');
    const fallback = readFileSync(resolve(ROOT, 'components/SuperadminSecurityOverviewErrorFallback.tsx'), 'utf8');

    expect(grid).not.toContain('sa-w-');
    expect(grid).toContain('role="progressbar"');
    expect(gov).toContain('id="impersonate-target-admin"');
    expect(gov).toContain('id="impersonate-duration"');
    expect(gov).toContain('min-h-11');
    expect(iso).toContain('id="isolation-source-tenant"');
    expect(iso).toContain('id="isolation-target-tenant"');
    expect(iso).toContain('id="isolation-probe-endpoint"');
    expect(iso).toContain('min-h-11');
    expect(table).toContain('id="security-overview-threat-search"');
    expect(table).toContain('id="security-overview-severity-filter"');
    expect(table).toContain('min-h-11');
    expect(fallback).toContain('min-h-11');
    expect(hook).toContain('1000');
    expect(hook.split('\n').length).toBeLessThanOrEqual(150);
  });
});
