// RESPONSIBILITY: Enforces SaaS plan booleans (apiAccess, exportAccess, advancedReports, backupPolicy), storageLimitBytes, and mod_api_access/mod_export_import bundle gates.
// FLOW: Admin/Manager/Superadmin export, API-key, report, and upload services -> CorePlanCapabilityService -> PostgreSQL (superadmin_saas_plans, superadmin_features_*)

import { ForbiddenException, Injectable } from '@nestjs/common';

import {
  evaluateSubscriptionStanding,
  isOverrideExpired,
  normalizeSubscriptionStatus,
} from '@/core/feature-governance/core-feature-entitlement-resolver.js';

export type PlanCapabilityKey = 'apiAccess' | 'exportAccess' | 'advancedReports';

export interface CapabilityQueryExecutor {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

export interface PlanCapabilitiesSnapshot {
  readonly planName: string | null;
  readonly apiAccess: boolean;
  readonly exportAccess: boolean;
  readonly advancedReports: boolean;
  readonly backupPolicy: string | null;
  readonly storageLimitBytes: bigint | null;
  readonly subscriptionStanding: string;
}

interface PlanCapabilityRow {
  readonly library_status?: string | null;
  readonly subscription_status?: string | null;
  readonly is_expired?: boolean | null;
  readonly plan_name?: string | null;
  readonly api_access?: boolean | null;
  readonly export_access?: boolean | null;
  readonly advanced_reports?: boolean | null;
  readonly backup_policy?: string | null;
  readonly storage_limit_bytes?: string | number | null;
}

interface FeatureBundleRow {
  readonly module_id: string;
  readonly platform_default: boolean;
}

interface FeatureOverrideStatusRow {
  readonly module_id: string;
  readonly override_status?: string | null;
  readonly expires_at?: string | null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BUNDLE_BY_CAPABILITY: Partial<Record<PlanCapabilityKey, string>> = {
  apiAccess: 'mod_api_access',
  exportAccess: 'mod_export_import',
};

function unwrapRows<T>(raw: unknown): T[] {
  if (Array.isArray(raw) && Array.isArray(raw[0])) return raw[0] as T[];
  return Array.isArray(raw) ? (raw as T[]) : [];
}

@Injectable()
export class CorePlanCapabilityService {
  async loadCapabilities(executor: CapabilityQueryExecutor, libraryId: string): Promise<PlanCapabilitiesSnapshot> {
    const normalized = libraryId?.trim().toLowerCase() ?? '';
    if (!UUID_RE.test(normalized)) {
      throw new ForbiddenException({
        errorCode: 'CAPABILITY.CONTEXT.MISSING',
        messageKey: 'capability.context.missing',
        message: 'Verified library UUID is required for plan capability checks.',
      });
    }

    const rows = unwrapRows<PlanCapabilityRow>(
      await executor.query(
        `SELECT l.status AS library_status,
                sub.status AS subscription_status,
                (sub.expires_at IS NOT NULL AND sub.expires_at <= NOW()) AS is_expired,
                p.name AS plan_name,
                p.api_access, p.export_access, p.advanced_reports,
                p.backup_policy, p.storage_limit_bytes::text AS storage_limit_bytes
         FROM public.libraries l
         LEFT JOIN LATERAL (
           SELECT s.plan_id, s.status, s.expires_at
           FROM public.superadmin_saas_subscriptions s
           WHERE s.library_id = l.id AND s.deleted_at IS NULL
             AND s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED')
             AND (s.starts_at IS NULL OR s.starts_at <= NOW())
           ORDER BY s.updated_at DESC, s.id DESC LIMIT 1
         ) sub ON TRUE
         LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
         WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1`,
        [normalized],
      ),
    );
    const row = rows[0];
    const libStatus = String(row?.library_status ?? '').trim().toUpperCase();
    const standing = evaluateSubscriptionStanding(
      normalizeSubscriptionStatus(row?.subscription_status),
      Boolean(row?.is_expired),
      libStatus !== '' && libStatus !== 'ACTIVE' && libStatus !== 'TRIAL',
    );

    const [bundleRows, overrideRows] = await Promise.all([
      executor.query(
        `SELECT f.module_id, f.platform_default
         FROM public.superadmin_features_overview_records f
         WHERE f.deleted_at IS NULL AND f.module_id = ANY($1::text[])`,
        [['mod_api_access', 'mod_export_import']],
      ).then((raw) => unwrapRows<FeatureBundleRow>(raw)),
      executor.query(
        `SELECT o.module_id, o.override_status, o.expires_at
         FROM public.superadmin_features_tenant_overrides_records o
         WHERE o.deleted_at IS NULL AND o.tenant_id = $1 AND o.branch_id IS NULL AND o.module_id = ANY($2::text[])
         ORDER BY o.updated_at DESC`,
        [normalized, ['mod_api_access', 'mod_export_import']],
      ).then((raw) => unwrapRows<FeatureOverrideStatusRow>(raw)),
    ]);
    const nowMs = Date.now();
    const bundleAllowed = (moduleId: string): boolean => {
      const activeOverride = overrideRows.find(
        (o) => o.module_id === moduleId && !isOverrideExpired(o.expires_at, nowMs),
      );
      if (activeOverride?.override_status === 'Force_Disabled') return false;
      if (activeOverride?.override_status === 'Force_Enabled') return true;
      const b = bundleRows.find((r) => r.module_id === moduleId);
      if (!b) return true;
      return Boolean(b.platform_default);
    };

    const storageRaw = row?.storage_limit_bytes;
    const storageLimitBytes =
      storageRaw !== null && storageRaw !== undefined && /^\d+$/.test(String(storageRaw))
        ? BigInt(storageRaw)
        : null;

    return Object.freeze({
      planName: row?.plan_name ?? null,
      apiAccess: Boolean(row?.api_access) && bundleAllowed('mod_api_access'),
      exportAccess: Boolean(row?.export_access) && bundleAllowed('mod_export_import'),
      advancedReports: Boolean(row?.advanced_reports),
      backupPolicy: row?.backup_policy ?? null,
      storageLimitBytes,
      subscriptionStanding: standing,
    });
  }

  async assertCapability(executor: CapabilityQueryExecutor, libraryId: string, capability: PlanCapabilityKey): Promise<void> {
    const snap = await this.loadCapabilities(executor, libraryId);
    if (snap.subscriptionStanding === 'SUSPENDED' || snap.subscriptionStanding === 'EXPIRED') {
      throw new ForbiddenException({
        errorCode: `CAPABILITY.SUBSCRIPTION.${snap.subscriptionStanding}`,
        messageKey: `capability.subscription.${snap.subscriptionStanding.toLowerCase()}`,
        message: `Cannot use ${capability} while subscription is ${snap.subscriptionStanding.toLowerCase()}.`,
      });
    }
    if (!snap[capability]) {
      throw new ForbiddenException({
        errorCode: `CAPABILITY.${capability.toUpperCase()}.LOCKED`,
        messageKey: `capability.${capability}.locked`,
        message: `${capability} is disabled by your current plan or feature bundle (${BUNDLE_BY_CAPABILITY[capability] ?? capability}). Upgrade to unlock.`,
        details: { capability, planName: snap.planName, bundleId: BUNDLE_BY_CAPABILITY[capability] ?? null },
      });
    }
  }

  async assertStorageWithinLimit(
    executor: CapabilityQueryExecutor,
    libraryId: string,
    currentBytes: bigint,
    requestedDeltaBytes: bigint,
  ): Promise<void> {
    const snap = await this.loadCapabilities(executor, libraryId);
    if (snap.subscriptionStanding === 'SUSPENDED' || snap.subscriptionStanding === 'EXPIRED') {
      throw new ForbiddenException({
        errorCode: `CAPABILITY.SUBSCRIPTION.${snap.subscriptionStanding}`,
        messageKey: `capability.subscription.${snap.subscriptionStanding.toLowerCase()}`,
        message: `Cannot upload files while subscription is ${snap.subscriptionStanding.toLowerCase()}.`,
      });
    }
    if (snap.storageLimitBytes === null) {
      if (snap.planName === null) {
        throw new ForbiddenException({
          errorCode: 'QUOTA.SUBSCRIPTION.REQUIRED',
          messageKey: 'quota.subscription.required',
          message: 'An active subscription plan is required for storage uploads.',
        });
      }
      return;
    }
    if (currentBytes + requestedDeltaBytes > snap.storageLimitBytes) {
      throw new ForbiddenException({
        errorCode: 'QUOTA.STORAGE.EXCEEDED',
        messageKey: 'quota.storage.exceeded',
        message: `Storage limit exceeded for plan ${snap.planName ?? 'current plan'}.`,
        details: {
          currentBytes: currentBytes.toString(),
          requestedDeltaBytes: requestedDeltaBytes.toString(),
          storageLimitBytes: snap.storageLimitBytes.toString(),
        },
      });
    }
  }
}
