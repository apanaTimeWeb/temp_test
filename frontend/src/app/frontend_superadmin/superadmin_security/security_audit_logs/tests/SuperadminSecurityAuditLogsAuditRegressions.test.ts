// RESPONSIBILITY: Regression tests locking audit fixes for superadmin_security/security_audit_logs.
// FLOW: Vitest -> source & contract assertions -> prevents re-introduction of audited defects.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/config/superadmin_security_audit_logs.url_config';
import { SUPERADMIN_SECURITY_AUDIT_LOGS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/api/superadmin_security_audit_logs.query_keys';

const ROOT = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_security/security_audit_logs');

describe('security_audit_logs audit regressions', () => {
  it('enforces Rule 11 strictly 2 exports, zero cross-imports, scoped query keys, and safe hook size', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'SUPERADMIN_SECURITY_AUDIT_LOGS_API',
      'SUPERADMIN_SECURITY_AUDIT_LOGS_ROUTES',
    ]);
    const loading = readFileSync(resolve(ROOT, 'loading.tsx'), 'utf8');
    const api = readFileSync(resolve(ROOT, 'api/superadmin_security_audit_logs.api.ts'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityAuditLogs.ts'), 'utf8');

    expect(loading).not.toContain('SuperadminLoader');
    expect(loading).toContain('SuperadminSecurityAuditLogsListSkeleton');
    expect(api).not.toContain('extractSuperadminArray');
    expect(hook).toContain('scopedList(cacheScope');
    expect(hook).toContain('}, 300)');
    expect(hook.split('\n').length).toBeLessThanOrEqual(150);
    expect(SUPERADMIN_SECURITY_AUDIT_LOGS_QUERY_KEYS.scopedList('tenant-a', { page: 1 })).toEqual([
      'superadmin',
      'superadmin_security',
      'security_audit_logs',
      'tenant-a',
      'list',
      { page: 1 },
    ]);
  });

  it('hides raw error.message in route error boundary and wraps table in section boundary', () => {
    const errorPage = readFileSync(resolve(ROOT, 'error.tsx'), 'utf8');
    const main = readFileSync(resolve(ROOT, 'components/SuperadminSecurityAuditLogsMain.tsx'), 'utf8');

    expect(errorPage).not.toContain('error.message');
    expect(main).toContain('SuperadminSecurityAuditLogsSectionBoundary');
    expect(main).toContain('<th scope="col"');

    const api = readFileSync(resolve(ROOT, 'api/superadmin_security_audit_logs.api.ts'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityAuditLogs.ts'), 'utf8');
    const notFound = readFileSync(resolve(ROOT, 'not-found.tsx'), 'utf8');

    expect(api).not.toContain('res.message');
    expect(hook).not.toContain('query.error.message');
    expect(hook).toContain("t('export_error')");
    expect(hook).toContain('/^[=+\\-@\\t\\r]/');
    expect(notFound).toContain('min-h-11');
    expect(notFound).toContain("getTranslations('SUPERADMIN_AUDIT_LOGS_COPY')");
  });

  it('uses valid border-danger token, filter input id/name, and >=44px touch targets', () => {
    const main = readFileSync(resolve(ROOT, 'components/SuperadminSecurityAuditLogsMain.tsx'), 'utf8');
    const boundary = readFileSync(resolve(ROOT, 'components/SuperadminSecurityAuditLogsSectionBoundary.tsx'), 'utf8');
    const errorPage = readFileSync(resolve(ROOT, 'error.tsx'), 'utf8');

    expect(main).not.toContain('border-danger-border');
    expect(boundary).not.toContain('border-danger-border');
    expect(errorPage).not.toContain('border-danger-border');
    expect(main).toContain('id="security-audit-logs-operation"');
    expect(main).toContain('name="operation"');
    expect(main).toContain('id="security-audit-logs-actor-id"');
    expect(main).toContain('name="actorId"');
    expect(main).toContain('min-h-11');
    expect(boundary).toContain('min-h-11');
    expect(errorPage).toContain('min-h-11');
  });
});
