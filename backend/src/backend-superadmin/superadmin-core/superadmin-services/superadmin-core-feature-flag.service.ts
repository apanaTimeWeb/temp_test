// RESPONSIBILITY: Rule 108 role-core forwarding adapter; no entity, business policy or authorization bypass.
// FLOW: controller/service callers -> SuperadminCoreFeatureFlagService -> CoreFeatureFlagService

import { Injectable, Logger, Optional } from '@nestjs/common';

import {
  normalizeFeatureFlagQuery,
  type CoreFeatureFlagService,
  type FeatureFlagQuery,
} from '@/core/feature-governance/core-feature-flag.service.js';

/**
 * Superadmin role-core forwarding adapter for dynamic feature-flag evaluation.
 */
@Injectable()
export class SuperadminCoreFeatureFlagService {
  private readonly logger = new Logger(SuperadminCoreFeatureFlagService.name);

  constructor(@Optional() private readonly core?: Pick<CoreFeatureFlagService, 'isEnabled'>) {}

  /**
   * Evaluates a feature flag dynamically and fails closed on invalid scope or core errors.
   */
  async isEnabled(query: Readonly<FeatureFlagQuery>): Promise<boolean> {
    const scope = normalizeFeatureFlagQuery(query);
    if (!this.core || !scope) return false;
    try {
      return (await this.core.isEnabled(scope)) === true;
    } catch (err: unknown) {
      this.logger.warn(`Feature flag evaluation failed open=false: ${err instanceof Error ? err.message : 'unknown error'}`);
      return false;
    }
  }
}
