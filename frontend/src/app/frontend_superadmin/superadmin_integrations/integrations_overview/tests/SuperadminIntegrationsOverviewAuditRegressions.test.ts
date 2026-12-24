import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SUPERADMIN_INTEGRATIONS_OVERVIEW_API,
  SUPERADMIN_INTEGRATIONS_OVERVIEW_ROUTES,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/config/superadmin_integrations_overview.url_config';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.query_keys';
import { extractIntegrationsArray } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_overviewEnvelope';
import { resolveBackendProviderKey } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_providerKeyHelpers';
import {
  normalizeApiKeyItem,
  normalizeWebhookItem,
  normalizeWebhookRetryItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_webhooks_keysNormalizers';
import { RateLimitPolicyFormSchema } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/schemas/superadmin_integrations_overview.schema';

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

  it('prevents silent provider fallback, fake timestamps, hardcoded toggle env, and modal URL/status leaks', () => {
    const apiSource = readFileSync(resolve(LEAF_DIR, 'api/superadmin_integrations_overview.api.ts'), 'utf8');
    const modalSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminIntegrationsOverviewApiGuardSimulatorModal.tsx'), 'utf8');
    const normLines = readFileSync(resolve(LEAF_DIR, 'utils/superadmin_integrations_overviewNormalizers.ts'), 'utf8').split(/\r?\n/).length;
    const helperLines = readFileSync(resolve(LEAF_DIR, 'utils/superadmin_integrations_providerKeyHelpers.ts'), 'utf8').split(/\r?\n/).length;

    expect(apiSource).not.toContain("environment: 'PRODUCTION'");
    expect(apiSource).not.toContain("'Idempotency-Key': idempotencyKey");
    expect(modalSource).not.toContain('/api/v1/');
    expect(modalSource).toContain('StatusCodes.OK');
    expect(normLines).toBeLessThanOrEqual(120);
    expect(helperLines).toBeLessThanOrEqual(120);

    expect(resolveBackendProviderKey('gw_whatsapp')).toBe('META_WHATSAPP');
    expect(resolveBackendProviderKey('unknown_custom_gw')).toBe('UNKNOWN_CUSTOM_GW');

    const wh = normalizeWebhookItem({ id: 'wh-1', url: 'https://hooks.example.com' });
    expect(wh.createdAt).toBe('');
    expect(wh.successRate).toBe('—');
    expect(wh.isActive).toBe(false);

    const retry = normalizeWebhookRetryItem({ id: 'r-1' });
    expect(retry.statusCode).toBe(0);
    expect(retry.lastAttemptAt).toBe('');

    const key = normalizeApiKeyItem({ id: 'k-1' });
    expect(key.createdAt).toBe('');

    expect(
      RateLimitPolicyFormSchema.safeParse({
        requestsPerMinute: 100,
        dailyQuota: 1000,
        burstLimit: 9,
        enforceIpAllowlist: false,
        globalIpAllowlist: [],
      }).success,
    ).toBe(false);
    expect(
      RateLimitPolicyFormSchema.safeParse({
        requestsPerMinute: 100,
        dailyQuota: 0,
        burstLimit: 10,
        enforceIpAllowlist: false,
        globalIpAllowlist: [],
      }).success,
    ).toBe(true);
  });

  it('enforces Unit 17 audit fixes: border-danger across 3 components and min-h-11 in ApiGuardSimulatorModal', () => {
    for (const rel of [
      'components/SuperadminIntegrationsOverviewApiGuardSimulatorModal.tsx',
      'components/SuperadminIntegrationsOverviewRateLimitForm.tsx',
      'components/SuperadminIntegrationsOverviewSectionBoundary.tsx',
    ]) {
      const src = readFileSync(resolve(LEAF_DIR, rel), 'utf8');
      expect(src, `${rel} undefined token`).not.toContain('border-danger-border');
      expect(src, `${rel} semantic token`).toContain('border-danger');
    }
    const sim = readFileSync(resolve(LEAF_DIR, 'components/SuperadminIntegrationsOverviewApiGuardSimulatorModal.tsx'), 'utf8');
    expect(sim).toContain('min-h-11 min-w-11');
  });
});
