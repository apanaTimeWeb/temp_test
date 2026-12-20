import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SUPERADMIN_INTEGRATIONS_OVERVIEW_API,
  SUPERADMIN_INTEGRATIONS_OVERVIEW_ROUTES,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/config/superadmin_integrations_overview.url_config';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.query_keys';
import { extractIntegrationsArray } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_overviewEnvelope';

const LEAF_DIR = resolve(__dirname, '..');

describe('integrations_overview audit regressions', () => {
  it('encodes all dynamic path params in Rule 11 url_config', () => {
    expect(SUPERADMIN_INTEGRATIONS_OVERVIEW_ROUTES.root).toBe('/superadmin/superadmin_integrations/integrations_overview');
    expect(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewayDetail('gw/1?a=b')).toContain('gw%2F1%3Fa%3Db');
    expect(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookDelete('wh/2')).toContain('wh%2F2');
    expect(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookRetryTrigger('d/3')).toContain('d%2F3');
    expect(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeyRevoke('k/4')).toContain('k%2F4');
    expect(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.logDetail('l/5')).toContain('l%2F5');
  });

  it('scopes query keys and unwraps arrays locally without cross-imports', () => {
    const scope = { tenantId: 't1', userId: 'u1', branchId: 'b1' };
    expect(SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedGateways(scope)).toContain('t1');
    expect(SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedApiKeys(scope)).toContain('u1');
    expect(extractIntegrationsArray({ data: { items: [{ id: '1' }] } })).toEqual([{ id: '1' }]);
  });

  it('enforces leaf isolation, removes barrel re-export, and uses z-30 overlays', () => {
    const apiSource = readFileSync(resolve(LEAF_DIR, 'api/superadmin_integrations_overview.api.ts'), 'utf8');
    const whSource = readFileSync(resolve(LEAF_DIR, 'api/superadmin_integrations_webhooks_keys.api.ts'), 'utf8');
    const keysSource = readFileSync(resolve(LEAF_DIR, 'api/superadmin_integrations_api_keys.api.ts'), 'utf8');
    const loadingSource = readFileSync(resolve(LEAF_DIR, 'loading.tsx'), 'utf8');
    const logsSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminIntegrationsOverviewLogsPanel.tsx'), 'utf8');
    const entSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminIntegrationsOverviewEntitlementsPanel.tsx'), 'utf8');
    const probeSource = readFileSync(resolve(LEAF_DIR, 'hooks/useSuperadminIntegrationsApiGuardProbe.ts'), 'utf8');
    const mutSource = readFileSync(resolve(LEAF_DIR, 'hooks/useSuperadminIntegrationsOverviewMutations.ts'), 'utf8');
    const qSource = readFileSync(resolve(LEAF_DIR, 'hooks/useSuperadminIntegrationsQueries.ts'), 'utf8');
    const confirmSource = readFileSync(resolve(LEAF_DIR, 'hooks/useSuperadminIntegrationsOverviewConfirm.ts'), 'utf8');
    const notFoundSource = readFileSync(resolve(LEAF_DIR, 'not-found.tsx'), 'utf8');
    expect(apiSource).not.toContain('extractSuperadminArray');
    expect(apiSource).not.toContain('export {');
    expect(whSource).not.toContain('extractSuperadminArray');
    expect(keysSource).not.toContain('extractSuperadminArray');
    expect(loadingSource).not.toContain('SuperadminPageLoader');
    expect(logsSource).not.toContain('SuperadminTablePagination');
    expect(logsSource).not.toContain('z-50');
    expect((logsSource.match(/<th scope="col"/g) ?? []).length).toBe(7);
    expect((entSource.match(/<th scope="col"/g) ?? []).length).toBe(2);
    expect(entSource).not.toContain('aria-pressed');
    expect(probeSource).not.toContain('res.message');
    expect(probeSource).not.toContain('.error.message');
    expect(mutSource).not.toContain('res.message');
    expect(qSource).not.toContain('res.message');
    expect(confirmSource).not.toContain('border-border/');
    expect(notFoundSource).toContain("getTranslations('SUPERADMIN_INTEGRATIONS.COPY')");
    expect(notFoundSource).toContain('min-h-11');
    expect(notFoundSource).not.toMatch(/(?<!text-)text-secondary\b/);
    const en = JSON.parse(readFileSync(resolve(LEAF_DIR, 'locales/superadmin_integrations_overview_en.json'), 'utf8')) as {
      SUPERADMIN_INTEGRATIONS: { COPY: Record<string, string> };
    };
    const hi = JSON.parse(readFileSync(resolve(LEAF_DIR, 'locales/superadmin_integrations_overview_hi.json'), 'utf8')) as {
      SUPERADMIN_INTEGRATIONS: { COPY: Record<string, string> };
    };
    expect(Object.keys(hi.SUPERADMIN_INTEGRATIONS.COPY).sort()).toEqual(
      Object.keys(en.SUPERADMIN_INTEGRATIONS.COPY).sort(),
    );
  });
});
