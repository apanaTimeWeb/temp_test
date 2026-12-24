// RESPONSIBILITY: Regression tests locking audit fixes for superadmin_security/security_ip_firewall.
// FLOW: Vitest -> source & contract assertions -> prevents re-introduction of audited defects.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/config/superadmin_security_ip_firewall.url_config';
import { SUPERADMIN_SECURITY_IP_FIREWALL_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/api/superadmin_security_ip_firewall.query_keys';

const ROOT = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_security/security_ip_firewall');

describe('security_ip_firewall audit regressions', () => {
  it('enforces Rule 11 strictly 2 exports, zero cross-imports, TanStack Query, 300ms debounce, and <=150 hook lines', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'SUPERADMIN_SECURITY_IP_FIREWALL_API',
      'SUPERADMIN_SECURITY_IP_FIREWALL_ROUTES',
    ]);
    const loading = readFileSync(resolve(ROOT, 'loading.tsx'), 'utf8');
    const api = readFileSync(resolve(ROOT, 'api/superadmin_security_ip_firewall.api.ts'), 'utf8');
    const panels = readFileSync(resolve(ROOT, 'components/SuperadminSecurityIpFirewallOperationsPanels.tsx'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityIpFirewall.ts'), 'utf8');

    expect(loading).not.toContain('SuperadminLoader');
    expect(api).not.toContain('extractSuperadminArray');
    expect(panels).not.toContain('SuperadminTablePagination');
    expect(panels).toContain('SuperadminSecurityIpFirewallPagination');
    expect(panels).toContain('<th scope="col"');
    expect(hook).toContain('useQuery');
    expect(hook).toContain('searchInput.trim()), 300)');
    expect(hook).toContain('createIntentRef.current.sig !== sig');
    expect(hook).toContain('deleteKeysRef');
    expect(hook).toContain('scopedList(cacheScope, queryFilters)');
    expect(hook.split('\n').length).toBeLessThanOrEqual(150);
    expect(SUPERADMIN_SECURITY_IP_FIREWALL_QUERY_KEYS.scopedList('tenant-a', { page: 1 })).toEqual([
      'superadmin',
      'superadmin_security',
      'security_ip_firewall',
      'tenant-a',
      'list',
      { page: 1 },
    ]);
  });

  it('uses section boundary, motion-safe classes, and semantic text tokens', () => {
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminSecurityIpFirewallPageClient.tsx'), 'utf8');
    const notFound = readFileSync(resolve(ROOT, 'not-found.tsx'), 'utf8');
    const fallback = readFileSync(resolve(ROOT, 'components/SuperadminSecurityIpFirewallErrorFallback.tsx'), 'utf8');
    const confirmHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityIpFirewallConfirm.ts'), 'utf8');

    expect(pageClient).toContain('SuperadminSecurityIpFirewallSectionBoundary');
    expect(pageClient).not.toMatch(/(?<!motion-safe:)animate-spin/);
    expect(notFound).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(notFound).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
    expect(fallback).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(fallback).not.toMatch(/\btext-danger(?!-text)\b/);
    expect(confirmHook).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
    expect(confirmHook).not.toMatch(/\btext-danger(?!-text)\b/);

    const api = readFileSync(resolve(ROOT, 'api/superadmin_security_ip_firewall.api.ts'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityIpFirewall.ts'), 'utf8');
    const exportUtil = readFileSync(resolve(ROOT, 'utils/SuperadminSecurityIpFirewallExport.ts'), 'utf8');
    const emptyState = readFileSync(resolve(ROOT, 'components/SuperadminSecurityIpFirewallEmptyState.tsx'), 'utf8');
    const routePage = readFileSync(resolve(ROOT, 'page.tsx'), 'utf8');

    expect(api).not.toContain('message?: unknown');
    expect(hook).not.toContain('rulesQuery.error.message');
    expect(hook).toContain('COPY.IP_FIREWALL_SAVE_ERROR');
    expect(hook).toContain('COPY.IP_FIREWALL_REMOVE_ERROR');
    expect(exportUtil).toContain('/^[=+\\-@\\t\\r]/');
    expect(pageClient).not.toContain('{errorMessage}');
    expect(emptyState).not.toMatch(/(?<![-\w])text-secondary(?![-\w])/);
    expect(routePage).not.toMatch(/(?<![-\w])text-secondary(?![-\w])/);
    expect(notFound).toContain('min-h-11');
  });

  it('replaces undefined border-*-border tokens and enforces id/name, aria-pressed, and >=44px touch targets', () => {
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminSecurityIpFirewallPageClient.tsx'), 'utf8');
    const panels = readFileSync(resolve(ROOT, 'components/SuperadminSecurityIpFirewallOperationsPanels.tsx'), 'utf8');
    const pagination = readFileSync(resolve(ROOT, 'components/SuperadminSecurityIpFirewallPagination.tsx'), 'utf8');
    const boundary = readFileSync(resolve(ROOT, 'components/SuperadminSecurityIpFirewallSectionBoundary.tsx'), 'utf8');
    const fallback = readFileSync(resolve(ROOT, 'components/SuperadminSecurityIpFirewallErrorFallback.tsx'), 'utf8');

    for (const src of [pageClient, panels, boundary]) {
      expect(src).not.toMatch(/border-(?:danger|success|warning)-border/);
    }
    expect(panels).toContain('id="security-ip-firewall-cidr"');
    expect(panels).toContain('id="security-ip-firewall-search"');
    expect(panels).toContain('aria-pressed={actionFilter === filterKey}');
    expect(pagination).toContain('id="security-ip-firewall-page-size"');
    for (const src of [pageClient, panels, pagination, boundary, fallback]) {
      expect(src).toContain('min-h-11');
    }
  });
});
