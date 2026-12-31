// RESPONSIBILITY: Standalone harness for features-overview (offline test execution via FakeDataSource).
// FLOW: unit tests -> features-overview.harness.ts -> FakeDataSource -> repository -> services

import type { DataSource } from 'typeorm';

import { createFeaturesOverviewCoreStubs } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/contracts/core-contracts.stub.js';
import { SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';
import { SuperadminFeaturesOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-mappers/superadmin-features-overview-rag.mapper.js';
import { SuperadminFeaturesOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-mappers/superadmin-features-overview-response.mapper.js';
import { SuperadminFeaturesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-search.repository.js';
import { SuperadminFeaturesOverviewApiGuardSimulationService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-api-guard-simulation.service.js';
import { SuperadminFeaturesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-authorization.service.js';
import { SuperadminFeaturesOverviewPlanEntitlementUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-plan-entitlement-update.service.js';
import { SuperadminFeaturesOverviewPlatformModuleStateQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-platform-module-state-query.service.js';
import { SuperadminFeaturesOverviewPlatformToggleService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-platform-toggle.service.js';
import { FEATURES_OVERVIEW_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-tests/fixtures/superadmin-features-overview-mock-scenarios.js';
import type {
  FeaturesOverviewActorContext,
  PlatformModuleStateRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

function mapRecordToDbRow(record: PlatformModuleStateRecord): Record<string, unknown> {
  return {
    module_id: record.moduleId,
    module_key: record.key,
    name: record.name,
    description: record.description,
    category: record.category,
    min_plan_tier: record.minPlanTier,
    api_endpoints: [...record.apiEndpoints],
    platform_default: record.platformDefault,
    starter_plan_allowed: record.starterPlanAllowed,
    professional_plan_allowed: record.professionalPlanAllowed,
    enterprise_plan_allowed: record.enterprisePlanAllowed,
    custom_plan_allowed: Boolean(record.customPlanAllowed ?? record.isCore ?? false),
    updated_at: record.updatedAt,
  };
}

function createFakeOverviewDataSource(initial: readonly PlatformModuleStateRecord[]) {
  const rows = new Map<string, PlatformModuleStateRecord>(initial.map((r) => [r.moduleId, r]));
  const pgAuditLogs: Record<string, unknown>[] = [];
  const pgOutboxEvents: Record<string, unknown>[] = [];

  async function query(sql: string, params: unknown[] = []) {
    if (sql.includes('INSERT INTO public.superadmin_features_overview_records')) {
      const moduleId = String(params[0]);
      const record: PlatformModuleStateRecord = {
        moduleId,
        key: String(params[1]) as PlatformModuleStateRecord['key'],
        name: String(params[2]),
        description: String(params[3]),
        category: String(params[4]) as PlatformModuleStateRecord['category'],
        minPlanTier: String(params[5]) as PlatformModuleStateRecord['minPlanTier'],
        apiEndpoints: JSON.parse(String(params[6])) as readonly string[],
        platformDefault: Boolean(params[7]),
        starterPlanAllowed: Boolean(params[8]),
        professionalPlanAllowed: Boolean(params[9]),
        enterprisePlanAllowed: Boolean(params[10]),
        customPlanAllowed: Boolean(params[11]),
        portalScope: (params[12] as PlatformModuleStateRecord['portalScope']) ?? 'BOTH',
        parentModuleId: (params[13] as string | null) ?? null,
        isCore: Boolean(params[14]),
        updatedAt: new Date().toISOString(),
      };
      rows.set(moduleId, record);
      return [{ module_id: moduleId }];
    }
    if (sql.includes('INSERT INTO public.audit_logs')) {
      pgAuditLogs.push({ id: params[0], operation: params[3] });
      return [];
    }
    if (sql.includes('INSERT INTO public.outbox_events')) {
      pgOutboxEvents.push({ id: params[0], eventType: params[2] });
      return [];
    }
    if (sql.includes('FROM public.superadmin_features_overview_records') && sql.includes('module_id = $1')) {
      const found = rows.get(String(params[0]));
      return found ? [mapRecordToDbRow(found)] : [];
    }
    if (sql.includes('FROM public.superadmin_features_overview_records')) {
      return Array.from(rows.values())
        .sort((a, b) => a.moduleId.localeCompare(b.moduleId))
        .map((r) => mapRecordToDbRow(r));
    }
    return [];
  }

  return {
    isInitialized: true,
    pgAuditLogs,
    pgOutboxEvents,
    query,
    async transaction<T>(fn: (manager: { query: typeof query }) => Promise<T>): Promise<T> {
      return fn({ query });
    },
  };
}

export function createFeaturesOverviewHarness() {
  const fakeDs = createFakeOverviewDataSource(FEATURES_OVERVIEW_MOCK_SCENARIOS);
  const repository = new SuperadminFeaturesOverviewSearchRepository(fakeDs as unknown as DataSource);
  const stubs = createFeaturesOverviewCoreStubs();
  const auth = new SuperadminFeaturesOverviewAuthorizationService();
  const responseMapper = new SuperadminFeaturesOverviewResponseMapper();
  const ragMapper = new SuperadminFeaturesOverviewRagMapper();

  const listQuery = new SuperadminFeaturesOverviewPlatformModuleStateQueryService(
    auth,
    repository,
    responseMapper,
    ragMapper,
  );
  const toggleService = new SuperadminFeaturesOverviewPlatformToggleService(
    auth,
    repository,
    responseMapper,
    stubs.audit,
    stubs.outbox,
  );
  const entitlementService = new SuperadminFeaturesOverviewPlanEntitlementUpdateService(
    auth,
    repository,
    responseMapper,
    stubs.audit,
    stubs.outbox,
  );
  const simulationService = new SuperadminFeaturesOverviewApiGuardSimulationService(
    auth,
    repository,
  );

  const superadminActor: FeaturesOverviewActorContext = {
    actorId: '00000000-0000-4000-8000-000000000031',
    sessionId: '00000000-0000-4000-8000-000000000032',
    roleId: 'SUPERADMIN',
    permissions: Object.values(SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS),
    requestId: '00000000-0000-4000-8000-000000000033',
  };

  return {
    listQuery,
    toggleService,
    entitlementService,
    simulationService,
    stubs,
    fakeDs,
    superadminActor,
  };
}
