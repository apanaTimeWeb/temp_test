import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SUPERADMIN_SYSTEM_SETTINGS_QUERY_KEYS,
} from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/api/superadmin_settings_general_settings_library_configuration.query_keys';
import { INITIAL_LIBRARY_CONFIGURATION_VALUES } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/constants/SuperadminSettingsGeneralSettingsLibraryConfigurationStaticConstants';
import {
  extractLibraryConfigObject,
  toLibraryConfigFormValues,
  buildLibraryConfigUpdatePayload,
} from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/utils/SuperadminSettingsLibraryConfigEnvelope';

const LEAF_DIR = resolve(__dirname, '..');

describe('settings_library_configuration audit regressions', () => {
  it('exposes session-scoped query keys and isolates envelopes locally', () => {
    const scope = { tenantId: 't1', userId: 'u1', branchId: 'b1' };
    expect(SUPERADMIN_SYSTEM_SETTINGS_QUERY_KEYS.scopedAll(scope)).toContain('t1');
    expect(SUPERADMIN_SYSTEM_SETTINGS_QUERY_KEYS.scopedDetail(scope)).toContain('u1');
    expect(extractLibraryConfigObject({ data: { enableLateFees: true } })).toEqual({ enableLateFees: true });
    expect(extractLibraryConfigObject(null)).toBeNull();
  });

  it('maps DTO to form values and back to update payload cleanly', () => {
    const values = toLibraryConfigFormValues({
      ...INITIAL_LIBRARY_CONFIGURATION_VALUES,
      enableLateFees: true,
      gracePeriod: 5,
      penaltyPerDay: 25,
      notificationChannel: 'EMAIL',
    });
    expect(values.enableLateFees).toBe(true);
    expect(values.gracePeriod).toBe(5);
    const payload = buildLibraryConfigUpdatePayload(values);
    expect(payload.penaltyPerDay).toBe(25);
    expect(payload.notificationChannel).toBe('EMAIL');
  });

  it('preserves strict isolation and semantic token usage across repaired entrypoints', () => {
    const loadingSource = readFileSync(resolve(LEAF_DIR, 'loading.tsx'), 'utf8');
    const apiSource = readFileSync(resolve(LEAF_DIR, 'api/superadmin_settings_general_settings_library_configuration.api.ts'), 'utf8');
    const navSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSettingsGeneralSettingsLibraryConfigurationNavigation.tsx'), 'utf8');
    const pageSource = readFileSync(resolve(LEAF_DIR, 'page.tsx'), 'utf8');
    const notFoundSource = readFileSync(resolve(LEAF_DIR, 'not-found.tsx'), 'utf8');
    expect(loadingSource).not.toContain('SuperadminPageLoader');
    expect(apiSource).not.toContain('extractSuperadminObject');
    expect(navSource).not.toMatch(/(?<!text-)text-secondary\b/);
    expect(navSource).not.toContain('<h1');
    expect(pageSource).not.toMatch(/(?<!text-)text-secondary\b/);
    expect(notFoundSource).not.toMatch(/(?<!text-)text-secondary\b/);
  });
});
