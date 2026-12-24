// RESPONSIBILITY: Application service for integrations-overview API guard & library lookup probes (owns policy evaluation & response shaping, no SQL).
// FLOW: SuperadminIntegrationsOverviewController -> SuperadminIntegrationsOverviewApiGuardProbeService -> SuperadminIntegrationsOverviewReadRepository

import { HttpStatus, Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminIntegrationsOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/superadmin-integrations-overview-read.repository.js';

import type { SuperadminIntegrationsOverviewApiGuardProbeRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-dto/superadmin-integrations-overview-api-guard-probe-request.dto.js';

@Injectable()
export class SuperadminIntegrationsOverviewApiGuardProbeService {
  constructor(private readonly repository: SuperadminIntegrationsOverviewReadRepository) {}

  async listLibraries(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.integrations.overview.view', 'INTEGRATIONS.OVERVIEW.FORBIDDEN');
    const data = await this.repository.listLibrariesAsync();
    return { success: true, data, message: 'OK' };
  }

  async evaluateProbe(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    dto: SuperadminIntegrationsOverviewApiGuardProbeRequestDto,
  ) {
    assertSuperadminActor(actor, 'superadmin.integrations.overview.view', 'INTEGRATIONS.OVERVIEW.FORBIDDEN');
    const startedAt = Date.now();
    const facts = await this.repository.findTenantGuardFactsAsync({
      libraryId: dto.libraryId,
      tenantName: dto.tenantName,
    });
    const libRow = facts.library;
    const resolvedTenant = libRow ? `${libRow.name} (${libRow.code})` : (dto.tenantName?.trim() || 'Unregistered Tenant');
    const slug = (libRow?.code || dto.tenantName?.trim() || 'tenant').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') || 'tenant';
    const domain = `${slug}.library.internal`;
    const effectiveScenario = !libRow && (dto.libraryId?.trim() || dto.tenantName?.trim())
      ? 'unauthorized'
      : dto.scenario === 'authorized' && !facts.apiAccessEntitled
        ? 'feature_disabled'
        : dto.scenario;

    const status =
      effectiveScenario === 'authorized'
        ? HttpStatus.OK
        : effectiveScenario === 'rate_limit'
          ? HttpStatus.TOO_MANY_REQUESTS
          : effectiveScenario === 'unauthorized'
            ? HttpStatus.UNAUTHORIZED
            : HttpStatus.FORBIDDEN;
    const tokenPlaceholder = effectiveScenario === 'unauthorized' ? '<EXPIRED_OR_UNREGISTERED_KEY>' : '<VALID_API_KEY>';
    const payloads: Record<typeof effectiveScenario, Record<string, unknown>> = {
      authorized: { success: true, statusCode: HttpStatus.OK, message: `Authorized. Endpoint [${dto.endpoint}] verified against PostgreSQL tenant registry.`, tenant: resolvedTenant, planTier: facts.planTier, activePlatformApiKeys: facts.activeApiKeysCount, verdict: 'ALLOW' },
      feature_disabled: { success: false, statusCode: HttpStatus.FORBIDDEN, errorCode: 'FEATURE_DISABLED', error: 'Feature Disabled', message: `API access or target capability is disabled for "${resolvedTenant}" (plan: ${facts.planTier}).`, verdict: 'KILLSWITCH' },
      rate_limit: { success: false, statusCode: HttpStatus.TOO_MANY_REQUESTS, errorCode: 'RATE_LIMIT_EXCEEDED', error: 'Too Many Requests', message: `Rate limit quota exceeded for "${resolvedTenant}".`, retryAfter: 42 },
      ip_restricted: { success: false, statusCode: HttpStatus.FORBIDDEN, errorCode: 'IP_FIREWALL_BLOCK', error: 'Forbidden Client IP', message: `Client IP rejected by zero-trust allowlist for "${resolvedTenant}".` },
      unauthorized: { success: false, statusCode: HttpStatus.UNAUTHORIZED, errorCode: 'INVALID_API_KEY', error: 'Unauthorized Access', message: !libRow ? `Library tenant "${resolvedTenant}" was not found in PostgreSQL.` : 'API key is invalid or expired.' },
    };

    const data = {
      status,
      allowed: effectiveScenario === 'authorized',
      latencyMs: Math.max(1, Date.now() - startedAt),
      curlCommand: `curl -X ${dto.method} "https://api.libraryos.app${dto.endpoint}" \\\n  -H "Authorization: Bearer ${tokenPlaceholder}" \\\n  -H "X-Tenant-Domain: ${domain}" \\\n  -H "Content-Type: application/json"`,
      requestHeaders: { Authorization: `Bearer ${tokenPlaceholder}`, 'X-Tenant-Domain': domain, 'X-Enforcement-Layer': 'PlatformZeroTrustGatekeeper' },
      responsePayload: payloads[effectiveScenario],
    };
    return { success: true, data, message: 'Evaluated' };
  }
}
