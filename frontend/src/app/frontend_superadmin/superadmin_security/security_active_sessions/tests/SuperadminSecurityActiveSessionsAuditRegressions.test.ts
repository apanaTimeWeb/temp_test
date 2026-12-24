// RESPONSIBILITY: Regression tests locking audit fixes for superadmin_security/security_active_sessions.
// FLOW: Vitest -> source & contract assertions -> prevents re-introduction of audited defects.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/config/superadmin_security_active_sessions.url_config';
import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/api/superadmin_security_active_sessions.query_keys';

const ROOT = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_security/security_active_sessions');

describe('security_active_sessions audit regressions', () => {
  it('enforces Rule 11 strictly 2 exports, zero cross-imports, TanStack Query, 300ms debounce, and <=150 hook lines', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API',
      'SUPERADMIN_SECURITY_ACTIVE_SESSIONS_ROUTES',
    ]);
    const loading = readFileSync(resolve(ROOT, 'loading.tsx'), 'utf8');
    const api = readFileSync(resolve(ROOT, 'api/superadmin_security_active_sessions.api.ts'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityActiveSessions.ts'), 'utf8');

    expect(loading).not.toContain('SuperadminLoader');
    expect(api).not.toContain('extractSuperadminArray');
    expect(hook).toContain('useQuery');
    expect(hook).toContain('searchInput.trim()), 300)');
    expect(hook).toContain('intentKeysRef');
    expect(hook).toContain('scopedList(cacheScope, queryFilters)');
    expect(hook.split('\n').length).toBeLessThanOrEqual(150);
    expect(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_QUERY_KEYS.scopedList('tenant-a', { page: 1 })).toEqual([
      'superadmin',
      'superadmin_security',
      'security_active_sessions',
      'tenant-a',
      'list',
      { page: 1 },
    ]);
  });

  it('uses section boundary, motion-safe classes, and semantic text tokens', () => {
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminSecurityActiveSessionsPageClient.tsx'), 'utf8');
    const notFound = readFileSync(resolve(ROOT, 'not-found.tsx'), 'utf8');
    const fallback = readFileSync(resolve(ROOT, 'components/SuperadminSecurityActiveSessionsErrorFallback.tsx'), 'utf8');
    const confirmHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityActiveSessionsConfirm.ts'), 'utf8');

    expect(pageClient).toContain('SuperadminSecurityActiveSessionsSectionBoundary');
    expect(pageClient).not.toMatch(/(?<!motion-safe:)animate-spin/);
    expect(notFound).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(notFound).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
    expect(fallback).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(fallback).not.toMatch(/\btext-danger(?!-text)\b/);
    expect(confirmHook).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
    expect(confirmHook).not.toMatch(/\btext-danger(?!-text)\b/);

    const api = readFileSync(resolve(ROOT, 'api/superadmin_security_active_sessions.api.ts'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityActiveSessions.ts'), 'utf8');
    const emptyState = readFileSync(resolve(ROOT, 'components/SuperadminSecurityActiveSessionsEmptyState.tsx'), 'utf8');
    const routePage = readFileSync(resolve(ROOT, 'page.tsx'), 'utf8');

    expect(api).not.toContain('message?: unknown');
    expect(hook).not.toContain('sessionsQuery.error.message');
    expect(hook).not.toContain('SESSION_TERMINATION_UNAVAILABLE');
    expect(hook).toContain('SESSION_REVOKE_ERROR');
    expect(hook).toContain('SESSION_REVOKE_ALL_ERROR');
    expect(pageClient).not.toContain('{errorMessage}');
    expect(emptyState).not.toMatch(/(?<![-\w])text-secondary(?![-\w])/);
    expect(routePage).not.toMatch(/(?<![-\w])text-secondary(?![-\w])/);
    expect(notFound).toContain('min-h-11');
  });

  it('enforces search id/name, aria-pressed scope pills, >=44px touch targets, and formatted timestamps', () => {
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminSecurityActiveSessionsPageClient.tsx'), 'utf8');
    const panels = readFileSync(resolve(ROOT, 'components/SuperadminSecurityActiveSessionsOperationsPanels.tsx'), 'utf8');
    const fallback = readFileSync(resolve(ROOT, 'components/SuperadminSecurityActiveSessionsErrorFallback.tsx'), 'utf8');
    const mapper = readFileSync(resolve(ROOT, 'utils/SuperadminSecurityActiveSessionsMapper.ts'), 'utf8');

    expect(pageClient).toContain('id="security-active-sessions-search"');
    expect(pageClient).toContain('name="search"');
    expect(pageClient).toContain('aria-pressed={sessionScope === \'all\'}');
    expect(pageClient).toContain('min-h-11');
    expect(panels).toContain('min-h-11');
    expect(fallback).toContain('min-h-11');
    expect(mapper).toContain('formatSessionTimestamp');
  });
});
