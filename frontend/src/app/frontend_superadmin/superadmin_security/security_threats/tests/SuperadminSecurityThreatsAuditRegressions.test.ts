import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const LEAF = join(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_security/security_threats',
);

const read = (rel: string) => readFileSync(join(LEAF, rel), 'utf8');

describe('superadmin_security/security_threats audit regressions', () => {
  it('enforces Rule 11 url_config exports, leaf-local boundaries, and fail-closed API parsing', () => {
    const urlConfig = read('config/superadmin_security_threats.url_config.ts');
    const exports = [...urlConfig.matchAll(/^export\s+const\s+([A-Z0-9_]+)/gm)].map((m) => m[1]);
    expect(exports).toEqual([
      'SUPERADMIN_SECURITY_THREATS_ROUTES',
      'SUPERADMIN_SECURITY_THREATS_API',
    ]);

    const api = read('api/superadmin_security_threats.api.ts');
    expect(api).not.toContain('extractSuperadminArray');
    expect(api).not.toContain('extractSuperadminObject');
    expect(api).toContain('extractSecurityThreatsObject');
    expect(api).toContain('extractSecurityThreatsArray');
    expect(api).toContain('Malformed security threats list payload');
    expect(api).not.toContain('message?: unknown');
    expect(api).toContain('Malformed security threat record');

    const loading = read('loading.tsx');
    expect(loading).not.toContain('SuperadminPageLoader');
    expect(loading).toContain('SuperadminSecurityThreatsListSkeleton');

    const hook = read('hooks/useSuperadminSecurityThreats.ts');
    expect(hook).toContain('useQuery');
    expect(hook).toContain('keepPreviousData');
    expect(hook).toContain('scopedList');
    expect(hook).toContain('createIntentRef');
    expect(hook).toContain('mitigateKeysRef');
    expect(hook).toContain(', 300)');
    expect(hook).not.toContain('threatsQuery.error');
    expect(hook).not.toContain('error.message');
    expect(hook).toContain("useTranslations('SUPERADMIN_SECURITY')");
    expect(hook.split(/\r?\n/).length).toBeLessThanOrEqual(150);

    const panels = read('components/SuperadminSecurityThreatsOperationsPanels.tsx');
    expect(panels).not.toContain('SuperadminTablePagination');
    expect(panels).toContain('SuperadminSecurityThreatsPagination');
    expect(panels).toContain('SuperadminSecurityThreatsReportForm');
    expect(panels.split(/\r?\n/).length).toBeLessThanOrEqual(300);

    const pageClient = read('components/SuperadminSecurityThreatsPageClient.tsx');
    expect(pageClient).toContain('SuperadminSecurityThreatsSectionBoundary');
    expect(pageClient).not.toContain('SUPERADMIN_NAVIGATION_ROUTES');
    expect(pageClient).toContain('SUPERADMIN_SECURITY_THREATS_ROUTES.NAVIGATION');
    expect(pageClient).toContain("tCopy('COPY.THREATS_LOAD_ERROR')");
    expect(pageClient).not.toContain('{errorMessage}');
    expect(read('utils/SuperadminSecurityThreatsCsv.ts')).toContain('/^[=+\\-@\\t\\r]/');
    expect(read('not-found.tsx')).toContain('min-h-11');
  });

  it('uses safe motion classes and semantic text tokens across repaired surfaces', () => {
    const files = [
      'not-found.tsx',
      'page.tsx',
      'components/SuperadminSecurityThreatsEmptyState.tsx',
      'components/SuperadminSecurityThreatsErrorFallback.tsx',
      'components/SuperadminSecurityThreatsPageClient.tsx',
      'components/SuperadminSecurityThreatsOperationsPanels.tsx',
      'components/SuperadminSecurityThreatsReportForm.tsx',
      'hooks/useSuperadminSecurityThreatsConfirm.ts',
    ];

    for (const rel of files) {
      const src = read(rel);
      expect(src, `${rel} unsafe spin`).not.toMatch(/(?<!motion-safe:)animate-spin/);
      expect(src, `${rel} unsafe active scale`).not.toMatch(/(?<!motion-safe:)active:scale-95/);
      expect(src, `${rel} bare text-primary/text-secondary`).not.toMatch(
        /(?<!text-)\btext-(?:primary|secondary)(?!-)\b/,
      );
      expect(src, `${rel} bare text-danger`).not.toMatch(/\btext-danger(?!-text)\b/);
      expect(src, `${rel} bare ring-primary`).not.toMatch(/\bring-primary\b/);
    }
  });

  it('replaces undefined border/shadow tokens, adds id/name and min-h-11, and delays CSV revokeObjectURL', () => {
    const files = [
      'components/SuperadminSecurityThreatsPageClient.tsx',
      'components/SuperadminSecurityThreatsOperationsPanels.tsx',
      'components/SuperadminSecurityThreatsReportForm.tsx',
      'components/SuperadminSecurityThreatsPagination.tsx',
      'components/SuperadminSecurityThreatsErrorFallback.tsx',
      'components/SuperadminSecurityThreatsSectionBoundary.tsx',
    ];
    for (const rel of files) {
      const content = read(rel);
      expect(content).not.toMatch(/\bborder-(?:danger|success|warning|info|primary)-border\b/);
      expect(content).not.toContain('shadow-card');
      expect(content).toContain('min-h-11');
    }
    expect(read('components/SuperadminSecurityThreatsOperationsPanels.tsx')).toContain('id="security-threats-search"');
    expect(read('components/SuperadminSecurityThreatsOperationsPanels.tsx')).toContain('id="security-threats-severity-filter"');
    expect(read('components/SuperadminSecurityThreatsOperationsPanels.tsx')).toContain('id="security-threats-status-filter"');
    expect(read('components/SuperadminSecurityThreatsReportForm.tsx')).toContain('id="security-threat-source-ip"');
    expect(read('components/SuperadminSecurityThreatsPagination.tsx')).toContain('id="security-threats-page-size"');
    expect(read('utils/SuperadminSecurityThreatsCsv.ts')).toContain('1000');
  });
});
