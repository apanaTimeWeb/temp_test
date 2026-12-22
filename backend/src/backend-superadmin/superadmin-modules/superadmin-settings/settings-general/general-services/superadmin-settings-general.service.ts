// RESPONSIBILITY: Application service for settings-general: validates all 9 domain settings sections and delegates atomic PostgreSQL persistence to SettingsGeneralRepositoryPort.
// FLOW: Query/Command Controllers -> SuperadminSettingsGeneralService -> SettingsGeneralRepositoryPort -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  DEFAULT_GENERAL_SETTINGS_STATE,
  SUPERADMIN_SETTINGS_GENERAL_CONSTANTS,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-constants/superadmin-settings-general-constants.js';
import {
  SuperadminSettingsGeneralConfigSchema,
  SuperadminSettingsGeneralFullSchema,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-dto/superadmin-settings-general.dto.js';
import {
  SuperadminSettingsGeneralNotFoundException,
  SuperadminSettingsGeneralValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-exceptions/superadmin-settings-general-exceptions.js';
import type {
  GeneralSettingsAuditMeta,
  SettingsGeneralActorContext,
  SettingsGeneralRepositoryPort,
  SuperadminSettingsGeneralState,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-types/superadmin-settings-general-types.js';

export type {
  SettingsGeneralActorContext,
  SettingsGeneralRepositoryPort,
  SuperadminSettingsGeneralState,
};
export { SuperadminSettingsGeneralConfigSchema, SuperadminSettingsGeneralFullSchema };

const { PERMISSIONS } = SUPERADMIN_SETTINGS_GENERAL_CONSTANTS;

@Injectable()
export class SuperadminSettingsGeneralService {
  constructor(private readonly repo: SettingsGeneralRepositoryPort) {}

  private toAuditMeta(actor: SettingsGeneralActorContext): GeneralSettingsAuditMeta {
    return {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId,
      ipAddress: actor.ipAddress,
    };
  }

  /**
   * @description Retrieves persisted general settings from PostgreSQL (strict read; never auto-writes on GET).
   */
  async getGeneral(actor: SettingsGeneralActorContext): Promise<SuperadminSettingsGeneralState> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, 'SETTINGS.GENERAL.FORBIDDEN');
    const state = await this.repo.getGeneralAsync();
    if (!state) {
      throw new SuperadminSettingsGeneralNotFoundException(
        'SETTINGS.GENERAL.NOT_FOUND',
        'No general settings have been configured yet.',
        'errors.not_found',
      );
    }
    return state;
  }

  /**
   * @description Validates and atomically persists general settings updates in PostgreSQL.
   */
  async updateGeneral(
    actor: SettingsGeneralActorContext,
    rawInput: unknown,
  ): Promise<SuperadminSettingsGeneralState> {
    assertSuperadminActor(actor, PERMISSIONS.UPDATE, 'SETTINGS.GENERAL.FORBIDDEN');
    const current = (await this.repo.getGeneralAsync()) ?? {
      ...DEFAULT_GENERAL_SETTINGS_STATE,
      updatedAt: new Date().toISOString(),
    };

    const nested = SuperadminSettingsGeneralFullSchema.safeParse(rawInput);
    if (nested.success) {
      const nextState: SuperadminSettingsGeneralState = {
        generalConfig: nested.data.generalConfig,
        branchDefaults: nested.data.branchDefaults ?? current.branchDefaults,
        securityPolicy: nested.data.securityPolicy ?? current.securityPolicy,
        uploadRestrictions: nested.data.uploadRestrictions ?? current.uploadRestrictions,
        maintenance: nested.data.maintenance ?? current.maintenance,
        dataRetention: nested.data.dataRetention ?? current.dataRetention,
        subscriptionGrace: nested.data.subscriptionGrace ?? current.subscriptionGrace,
        apiConfig: nested.data.apiConfig ?? current.apiConfig,
        gstTaxConfig: nested.data.gstTaxConfig ?? current.gstTaxConfig ?? DEFAULT_GENERAL_SETTINGS_STATE.gstTaxConfig,
        updatedAt: new Date().toISOString(),
      };
      return this.repo.saveGeneralAsync(nextState, 'UPDATE', this.toAuditMeta(actor));
    }

    const flat = SuperadminSettingsGeneralConfigSchema.safeParse(rawInput);
    if (!flat.success) {
      const message =
        rawInput && typeof rawInput === 'object' && 'generalConfig' in rawInput
          ? (nested.error.issues[0]?.message ?? 'Invalid general settings payload.')
          : (flat.error.issues[0]?.message ?? 'Invalid general settings payload.');
      throw new SuperadminSettingsGeneralValidationException(
        'SETTINGS.GENERAL.VALIDATION_FAILED',
        message,
        'errors.validation_failed',
      );
    }

    const nextState: SuperadminSettingsGeneralState = {
      ...current,
      generalConfig: flat.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveGeneralAsync(nextState, 'UPDATE', this.toAuditMeta(actor));
  }

  /**
   * @description Resets general settings to baseline defaults atomically in PostgreSQL.
   */
  async resetGeneral(actor: SettingsGeneralActorContext): Promise<SuperadminSettingsGeneralState> {
    assertSuperadminActor(actor, PERMISSIONS.UPDATE, 'SETTINGS.GENERAL.FORBIDDEN');
    const resetState: SuperadminSettingsGeneralState = {
      ...DEFAULT_GENERAL_SETTINGS_STATE,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveGeneralAsync(resetState, 'RESET', this.toAuditMeta(actor));
  }
}
