// RESPONSIBILITY: Syncs commercial SaaS plan capabilities (apiAccess, exportAccess, advancedReports) into superadmin_features_overview_records (SA 14.2/14.4).
// FLOW: SuperadminPlansPricingCatalogWriteService -> syncPlanCapabilitiesToFeatureRecords -> PostgreSQL (same tx, zero cross-submodule import)

export interface FeatureSyncExecutor {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

const COLUMN_BY_TIER: Readonly<Record<string, 'starter_plan_allowed' | 'professional_plan_allowed' | 'enterprise_plan_allowed' | 'custom_plan_allowed'>> = {
  STARTER: 'starter_plan_allowed',
  PROFESSIONAL: 'professional_plan_allowed',
  ENTERPRISE: 'enterprise_plan_allowed',
  CUSTOM: 'custom_plan_allowed',
};

/**
 * Keeps Screen 7 (Plans) and Screen 14 (Features) synchronized as one switchboard.
 * Only updates known tier columns (`STARTER`, `PROFESSIONAL`, `ENTERPRISE`, `CUSTOM`) for explicitly boolean flags.
 */
export async function syncPlanCapabilitiesToFeatureRecords(
  executor: FeatureSyncExecutor,
  tierType: string | null | undefined,
  capabilities: {
    readonly apiAccess?: boolean | null;
    readonly exportAccess?: boolean | null;
    readonly advancedReports?: boolean | null;
  },
): Promise<void> {
  const col = tierType ? COLUMN_BY_TIER[tierType.trim().toUpperCase()] : undefined;
  if (!col) return;

  const updates: Array<{ moduleIds: string[]; allowed: boolean }> = [];
  if (typeof capabilities.apiAccess === 'boolean') {
    updates.push({ moduleIds: ['mod_api_access'], allowed: capabilities.apiAccess });
  }
  if (typeof capabilities.exportAccess === 'boolean') {
    updates.push({ moduleIds: ['mod_export_import'], allowed: capabilities.exportAccess });
  }
  if (typeof capabilities.advancedReports === 'boolean') {
    updates.push({ moduleIds: ['mod_reports', 'mod_analytics'], allowed: capabilities.advancedReports });
  }

  for (const item of updates) {
    await executor.query(
      `UPDATE public.superadmin_features_overview_records
          SET ${col} = $1::boolean, updated_at = CURRENT_TIMESTAMP
        WHERE module_id = ANY($2::text[]) AND deleted_at IS NULL`,
      [item.allowed, item.moduleIds],
    );
  }
}
